import { build } from "esbuild";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const entry = fileURLToPath(new URL("./qa-fixture.ts", import.meta.url));
const { outputFiles } = await build({
  entryPoints: [entry],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: "es2022",
});
const script = outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
await writeFile(
  new URL("./qa-fixture.html", import.meta.url),
  '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HuMind · archivio sintetico QA</title><main style="max-width:640px;margin:50px auto;padding:20px;font:18px system-ui"><h1>Archivio sintetico QA</h1><p>Solo collaudo locale. Crea un nuovo vault cifrato con tre note inventate di dicembre 2026: due autorizzate alle analisi e una esclusa. Nessun dato personale, nessun accesso a vault precedenti. I consensi dell’app restano separati.</p><button id="create">Crea archivio di prova</button><p id="status" role="status"></p><a href="/profilo">Apri Profilo HuMind</a></main><script>' +
    script +
    "</script></html>",
);
