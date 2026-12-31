// Standalone synthetic QA only: never import into the web application.
// Explicit free variant, no paid routing, no retries or arbitrary inputs.
import { isFixedSyntheticRequest } from "./generative-qa.mjs";

export const freeModel = "openai/gpt-oss-20b:free";
const endpoint = "https://openrouter.ai/api/v1/chat/completions";

export function openCloudModel({ model, apiKey, fetcher = fetch }) {
  if (model !== freeModel) throw Error("Only the reviewed free model is permitted.");
  if (typeof apiKey !== "string" || !apiKey.trim() || /\s/.test(apiKey))
    throw Error("Missing QA API key.");
  const audit = [];
  let stopped = false;
  const seen = new Set();
  return {
    source: "openrouter:" + model,
    digest: null, // Remote weights cannot be independently hashed here.
    audit,
    async generate({ system, prompt, schema, signal }) {
      if (
        stopped ||
        audit.length >= 5 ||
        signal?.aborted ||
        seen.has(prompt) ||
        !isFixedSyntheticRequest({ system, prompt, schema })
      )
        throw Error("Cloud QA request blocked.");
      seen.add(prompt);
      const event = { status: "attempted", model };
      audit.push(event);
      try {
        const res = await fetcher(endpoint, {
          method: "POST",
          redirect: "error",
          headers: {
            Authorization: "Bearer " + apiKey,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.any([
            signal ?? new AbortController().signal,
            AbortSignal.timeout(90000),
          ]),
          body: JSON.stringify({
            model,
            stream: false,
            max_tokens: 1800,
            temperature: 0,
            provider: {
              allow_fallbacks: false,
              require_parameters: true,
              max_price: { prompt: 0, completion: 0, request: 0 },
              data_collection: "deny",
            },
            response_format: {
              type: "json_schema",
              json_schema: { name: "humind_qa", strict: false, schema },
            },
            messages: [
              { role: "system", content: system },
              { role: "user", content: prompt },
            ],
          }),
        });
        event.httpStatus = res.status;
        if (!res.ok) throw Error("HTTP failure");
        const envelope = await res.json();
        if (typeof envelope.usage?.cost === "number") event.cost = envelope.usage.cost;
        if (typeof envelope.provider === "string") event.provider = envelope.provider.slice(0, 100);
        // Missing accounting is not evidence of zero cost. Stop immediately.
        const choice = envelope.choices?.[0];
        if (
          envelope.error ||
          envelope.model !== model ||
          event.cost !== 0 ||
          choice?.error ||
          choice?.finish_reason !== "stop" ||
          typeof choice.message?.content !== "string"
        )
          throw Error("Incomplete or unverified free response");
        const draft = JSON.parse(choice.message.content);
        event.status = "received";
        return draft;
      } catch {
        stopped = true;
        event.status = "stopped";
        // Never log provider error bodies, credentials or response headers.
        throw Error("Cloud QA stopped; inspect redacted transport audit.");
      }
    },
  };
}
