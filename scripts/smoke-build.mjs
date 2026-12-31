import assert from "node:assert/strict";
import { createLocalWorker } from "./worker-runtime.mjs";

const worker = await createLocalWorker();
const origin = "http://127.0.0.1";
const routes = [
  "/",
  "/chat",
  "/diario",
  "/insight",
  "/mappa",
  "/profilo",
  "/pause",
  "/framework",
  "/knowledge",
  "/dream-lab",
];
let homeHtml = "";
for (const path of routes) {
  const response = await worker.fetch(new Request(`${origin}${path}`));
  const html = await response.text();
  assert.equal(response.status, 200, `${path}: HTTP ${response.status}`);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/, `${path}: HTML response`);
  assert.match(html, /HuMind|Hu-Mind/i, `${path}: expected app content`);
  assert.doesNotMatch(
    html,
    /fonts\.googleapis\.com|fonts\.gstatic\.com/,
    `${path}: no third-party font request`,
  );
  assert.match(html, /Aiuto e sicurezza/, `${path}: accessible support entry point`);
  if (path === "/") homeHtml = html;
  // SSR has no verified browser preference; protect every deep link until hydration.
  assert.match(html, /Verifica delle impostazioni/, `${path}: onboarding check before route`);
  assert.match(html, /tel:112/, `${path}: emergency resource before onboarding`);
  assert.match(html, /Telefono Amico Italia/, `${path}: listening resource before onboarding`);
  console.log(`PASS ${path}: HTTP ${response.status}`);
}
const assetPath = homeHtml.match(/(?:src|href)="(\/assets\/[^"?#]+)"/)?.[1];
assert.ok(assetPath, "Compiled HTML references a local build asset");
const asset = await worker.fetch(new Request(`${origin}${assetPath}`));
assert.equal(asset.status, 200, `Asset ${assetPath}`);
assert.ok((await asset.arrayBuffer()).byteLength > 0);
console.log(`PASS ${assetPath}: compiled asset served`);
const notFound = await worker.fetch(new Request(`${origin}/__humind_sprint0_missing__`));
assert.equal(notFound.status, 404, "Unknown route must report 404");
assert.match(await notFound.text(), /tel:112/, "Error page must retain emergency resource");
console.log("PASS unknown route: HTTP 404");
for (const visual of ["filo", "seta", "nodi"]) {
  const response = await worker.fetch(new Request(`${origin}/visuals/${visual}.webp`));
  assert.equal(response.status, 200, `${visual}: original local visual served`);
  assert.match(response.headers.get("content-type") ?? "", /image\/webp/);
  assert.ok((await response.arrayBuffer()).byteLength > 1000);
  console.log(`PASS local visual asset: ${visual}`);
}
const gated = await worker.fetch(
  new Request(`${origin}/api/account/session-check`, { method: "POST" }),
);
assert.equal(gated.status, 503, "Unconfigured account session check must be unavailable");
assert.deepEqual(await gated.json(), { authenticated: false });
assert.equal(gated.headers.get("cache-control"), "no-store");
console.log("PASS account session check disabled by default");
console.log(
  "16/16 compiled-worker smoke checks passed (local Node simulation, not Cloudflare runtime).",
);
