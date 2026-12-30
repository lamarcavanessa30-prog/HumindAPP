import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { parseArgs } from "node:util";
import { createLocalWorker } from "./worker-runtime.mjs";

const { values } = parseArgs({
  options: {
    port: { type: "string", default: "4173" },
    host: { type: "string", default: "127.0.0.1" },
    strictPort: { type: "boolean", default: true },
    "qa-fixtures": { type: "boolean", default: false },
  },
});
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid preview port.");
if (!["127.0.0.1", "localhost"].includes(values.host)) {
  throw new Error("HuMind preview is local-only; use 127.0.0.1 or localhost.");
}
const worker = await createLocalWorker();
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
    // Reject absolute request targets to avoid treating the preview like a proxy.
    if (url.origin !== `http://127.0.0.1:${port}`) {
      res.writeHead(400).end();
      return;
    }
    if (url.pathname === "/__qa/fixture") {
      if (!values["qa-fixtures"] || !["GET", "HEAD"].includes(req.method ?? "")) {
        res.writeHead(404).end();
        return;
      }
      const page = await readFile(new URL("./qa-fixture.html", import.meta.url));
      res
        .writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "content-security-policy":
            "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'",
        })
        .end(req.method === "HEAD" ? undefined : page);
      return;
    }
    const headers = new Headers();
    for (let i = 0; i < req.rawHeaders.length; i += 2)
      headers.append(req.rawHeaders[i], req.rawHeaders[i + 1]);
    const method = req.method ?? "GET";
    const request = new Request(url, {
      method,
      headers,
      ...(method !== "GET" && method !== "HEAD"
        ? { body: Readable.toWeb(req), duplex: "half" }
        : {}),
    });
    const response = await worker.fetch(request);
    res.statusCode = response.status;
    for (const [key, value] of response.headers) {
      if (key !== "set-cookie") res.setHeader(key, value);
    }
    const cookies = response.headers.getSetCookie();
    if (cookies.length) res.setHeader("set-cookie", cookies);
    if (!response.body || method === "HEAD") return res.end();
    Readable.fromWeb(response.body)
      .on("error", () => res.destroy())
      .pipe(res);
  } catch {
    // Don't log potentially sensitive request or response content.
    if (!res.headersSent) res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    res.end("Local preview error.");
  }
});
server.listen(port, "127.0.0.1", () => {
  console.log(`HuMind local worker preview: http://127.0.0.1:${port}`);
});
