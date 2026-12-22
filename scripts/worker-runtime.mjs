import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, relative, isAbsolute, extname, sep } from "node:path";

const publicRoot = fileURLToPath(new URL("../.output/public/", import.meta.url));
const mimeTypes = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

// Model only the ASSETS binding needed by the compiled Nitro worker locally.
// This is not a Cloudflare compatibility emulator or a production server.
async function fetchAsset(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405 });
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url).pathname);
  } catch {
    return new Response(null, { status: 400 });
  }
  const file = resolve(publicRoot, `.${pathname}`);
  const localPath = relative(publicRoot, file);
  if (
    !localPath ||
    localPath === ".." ||
    localPath.startsWith(`..${sep}`) ||
    isAbsolute(localPath)
  ) {
    return new Response(null, { status: 404 });
  }
  try {
    const bytes = await readFile(file);
    return new Response(request.method === "HEAD" ? null : bytes, {
      headers: {
        "content-type": mimeTypes[extname(file)] ?? "application/octet-stream",
        "content-length": String(bytes.length),
      },
    });
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EISDIR"].includes(error.code)) {
      return new Response(null, { status: 404 });
    }
    throw error;
  }
}

export async function createLocalWorker() {
  const { default: worker } = await import("../.output/server/index.mjs");
  if (typeof worker?.fetch !== "function")
    throw new Error("Compiled Nitro worker is missing fetch().");
  return {
    fetch(request) {
      return worker.fetch(
        request,
        { ASSETS: { fetch: fetchAsset } },
        {
          waitUntil(promise) {
            Promise.resolve(promise).catch(() =>
              console.error("Local worker background task failed."),
            );
          },
          passThroughOnException() {},
        },
      );
    },
  };
}
