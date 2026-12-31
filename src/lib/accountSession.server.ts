// Disabled by default. A verified identity check for the dedicated synthetic
// QA project only. This endpoint neither creates accounts nor authorizes sync.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type QaConfig = { url: string; key: string; ids: readonly string[] };
type Fetcher = typeof fetch;

function config(env: unknown): QaConfig | null {
  if (!env || typeof env !== "object") return null;
  const e = env as Record<string, unknown>;
  if (e.HUMIND_ACCOUNT_SESSION_CHECK !== "qa-only") return null;
  const ref = e.HUMIND_QA_SUPABASE_REF;
  const key = e.HUMIND_QA_SUPABASE_PUBLISHABLE_KEY;
  const ids = e.HUMIND_QA_ACCOUNT_IDS;
  if (
    typeof ref !== "string" ||
    !/^[a-z0-9]{20}$/.test(ref) ||
    typeof key !== "string" ||
    !/^sb_publishable_[A-Za-z0-9_-]{16,256}$/.test(key) ||
    typeof ids !== "string" ||
    ids.length > 73
  )
    return null;
  const list = ids.split(",").map((id) => id.toLowerCase());
  if (list.length !== 2 || new Set(list).size !== 2 || !list.every((id) => uuid.test(id)))
    return null;
  return { url: `https://${ref}.supabase.co`, key, ids: list };
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

// A bounded provider-response reader. No provider text is logged or returned.
async function readJson(response: Response): Promise<unknown> {
  if (
    !response.ok ||
    !response.body ||
    !/^application\/json(?:;|$)/i.test(response.headers.get("content-type") ?? "")
  )
    return null;
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let count = 0,
    result = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > 65536) return null;
      result += decoder.decode(value, { stream: true });
    }
    return JSON.parse(result + decoder.decode());
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

function reply(status: number, authenticated = false) {
  return new Response(JSON.stringify({ authenticated }), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}

export async function accountSessionCheck(
  request: Request,
  env: unknown,
  transport: Fetcher = fetch,
) {
  const qa = config(env);
  if (!qa) return reply(503);
  if (request.method !== "POST") return reply(405);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply(403);
  if (request.body !== null) return reply(400);
  const auth = request.headers.get("authorization") ?? "";
  if (auth.length > 8192 || !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth))
    return reply(401);
  try {
    // No local JWT decoding or trust in client-supplied identity. The Auth
    // service validates the bearer first; the Data API verifies it independently
    // and checks the live session row before returning its own account ID.
    const headers = { apikey: qa.key, authorization: auth, accept: "application/json" };
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(5000)]);
    const userResponse = await transport(`${qa.url}/auth/v1/user`, {
      method: "GET",
      headers,
      redirect: "error",
      cache: "no-store",
      signal,
    });
    if (userResponse.status === 401 || userResponse.status === 403) return reply(401);
    if (!userResponse.ok) return reply(503);
    const user = record(await readJson(userResponse));
    const id = typeof user?.id === "string" ? user.id.toLowerCase() : "";
    if (signal.aborted || !uuid.test(id) || user?.is_anonymous !== false || !qa.ids.includes(id))
      return reply(401);

    const liveResponse = await transport(`${qa.url}/rest/v1/rpc/humind_qa_session_identity`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: "{}",
      redirect: "error",
      cache: "no-store",
      signal,
    });
    if (liveResponse.status === 401 || liveResponse.status === 403) return reply(401);
    if (!liveResponse.ok) return reply(503);
    const live = record(await readJson(liveResponse));
    if (signal.aborted || !live || Object.keys(live).length !== 1 || live.accountId !== id)
      return reply(401);
    return reply(200, true);
  } catch {
    return reply(503);
  }
}
