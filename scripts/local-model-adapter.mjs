// Transport only. Callers must supply synthetic fixtures and verify offline
// configuration physically. A loopback service can otherwise forward requests.
const endpoint = "http://127.0.0.1:11434";
export async function openLocalModel({ model, fetcher = fetch }) {
  if (
    typeof model !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*:[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(model) ||
    /cloud|remote/i.test(model)
  )
    throw Error("Use an explicitly installed local model tag (no cloud).");
  const tags = await fetcher(endpoint + "/api/tags", {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!tags.ok) throw Error("Local model server unavailable.");
  const found = (await tags.json()).models?.find((m) => m.name === model || m.model === model);
  if (
    !found ||
    typeof found.size !== "number" ||
    found.size < 100000000 ||
    typeof found.digest !== "string" ||
    !found.digest.trim() ||
    found.remote_host ||
    found.remote_model
  )
    throw Error("No verified installed local model tag; use an offline model with local weights.");
  return {
    source: model,
    digest: found.digest,
    async generate({ system, prompt, schema, signal, maxTokens = 900 }) {
      const res = await fetcher(endpoint + "/api/chat", {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([
          signal ?? new AbortController().signal,
          AbortSignal.timeout(90000),
        ]),
        body: JSON.stringify({
          model,
          stream: false,
          format: schema,
          options: { temperature: 0, num_predict: maxTokens },
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
        }),
      });
      if (!res.ok) throw Error("Local model HTTP error");
      const envelope = await res.json();
      if (envelope.model !== model || envelope.done === false || envelope.done_reason === "length")
        throw Error("Model mismatch or incomplete response");
      return JSON.parse(envelope.message?.content ?? "");
    },
  };
}
