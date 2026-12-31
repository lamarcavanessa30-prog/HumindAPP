// Standalone synthetic QA only: never import into the web application.
// Explicit free variant, no paid routing, no retries or arbitrary inputs.
import { setTimeout as sleepTimer } from "node:timers/promises";
import { isFixedSyntheticRequest } from "./generative-qa.mjs";

export const minimumPauseMs = 60_000;
export const cloudCaseTimeoutMs = 170_000;
export const freeModel = "z-ai/glm-5.3:free";
const catalogEndpoint = "https://openrouter.ai/api/v1/models";
const zero = (value) => value === 0 || (typeof value === "string" && /^0(?:\.0+)?$/.test(value));

export async function verifyFreeCatalog(fetcher = fetch) {
  const res = await fetcher(catalogEndpoint, {
    method: "GET",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Error("Catalog unavailable");
  const envelope = await res.json();
  const matches = Array.isArray(envelope.data)
    ? envelope.data.filter((entry) => entry?.id === freeModel)
    : [];
  const entry = matches[0];
  const pricing = entry?.pricing;
  if (
    matches.length !== 1 ||
    !zero(pricing?.prompt) ||
    !zero(pricing?.completion) ||
    (Object.hasOwn(pricing, "request") && !zero(pricing.request)) ||
    ![
      "response_format",
      "structured_outputs",
      "temperature",
      "max_tokens",
      "reasoning_effort",
    ].every((parameter) => entry.supported_parameters?.includes(parameter)) ||
    !entry.architecture?.input_modalities?.includes("text") ||
    !entry.architecture?.output_modalities?.includes("text")
  )
    throw Error("Pinned model absent, nonzero price or incompatible catalog metadata");
  return { model: freeModel, status: "verified", promptPrice: 0, completionPrice: 0 };
}

const endpoint = "https://openrouter.ai/api/v1/chat/completions";

export function openCloudModel({
  model,
  apiKey,
  fetcher = fetch,
  clock = () => performance.now(),
  sleep = (ms, signal) => sleepTimer(ms, undefined, { signal }),
}) {
  if (model !== freeModel) throw Error("Only the reviewed free model is permitted.");
  if (typeof apiKey !== "string" || !apiKey.trim() || /\s/.test(apiKey))
    throw Error("Missing QA API key.");
  const audit = [];
  let stopped = false;
  let busy = false;
  let previousCompletedAt = null;
  const catalogAudit = { model, status: "not_checked" };
  let catalogCheck;
  const seen = new Set();
  return {
    source: "openrouter:" + model,
    digest: null, // Remote weights cannot be independently hashed here.
    audit,
    catalogAudit,
    async generate({ system, prompt, schema, signal }) {
      if (
        stopped ||
        busy ||
        audit.length >= 5 ||
        signal?.aborted ||
        seen.has(prompt) ||
        !isFixedSyntheticRequest({ system, prompt, schema })
      )
        throw Error("Cloud QA request blocked.");
      seen.add(prompt);
      busy = true;
      try {
        // Public, unauthenticated metadata only. No inference and no retry on failure.
        try {
          catalogCheck ??= verifyFreeCatalog(fetcher);
          Object.assign(catalogAudit, await catalogCheck);
          if (stopped || signal?.aborted || audit.length >= 5) throw Error("QA stopped");
        } catch {
          stopped = true;
          catalogAudit.status = "blocked";
          throw Error("Cloud QA blocked before inference; inspect catalog audit.");
        }
        // Rate-limit from completion of the previous POST; the first case has no artificial wait.
        let pauseSincePreviousMs = null;
        if (previousCompletedAt !== null) {
          try {
            const remaining = minimumPauseMs - (clock() - previousCompletedAt);
            if (remaining > 0) await sleep(Math.ceil(remaining), signal);
            pauseSincePreviousMs = Math.floor(clock() - previousCompletedAt);
            if (pauseSincePreviousMs < minimumPauseMs || signal?.aborted || stopped)
              throw Error("Pacing verification failed or cancelled");
          } catch {
            stopped = true;
            throw Error("Cloud QA stopped before next POST during pacing.");
          }
        }
        if (signal?.aborted || stopped) {
          stopped = true;
          throw Error("QA stopped before POST");
        }
        const event = { status: "attempted", model, pauseSincePreviousMs };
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
              reasoning: { effort: "low" },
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
          if (typeof envelope.provider === "string")
            event.provider = envelope.provider.slice(0, 100);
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
        } finally {
          previousCompletedAt = clock();
        }
      } finally {
        busy = false;
      }
    },
  };
}
