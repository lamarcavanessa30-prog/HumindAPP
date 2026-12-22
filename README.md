# HuMind

Prototipo applicativo di memoria narrativa: conversazione, diario, insight e Dream Lab. MIOS non fa parte di questo repository.

## Sviluppo locale

Requisiti riproducibili dello Sprint 0: Node.js 24 e Bun 1.5.0. Non sono necessarie chiavi API per il prototipo e i test.

```sh
bun install --frozen-lockfile --ignore-scripts
npm run dev
```

Controlli completi (typecheck applicativo e delle fixture, lint, test a runtime, build e smoke del worker):

```sh
npm run check
```

Per provare il bundle compilato senza pubblicarlo:

```sh
npm run build
npm run preview -- --port 4173
```

La preview usa il worker Nitro compilato e un binding locale per gli asset, solo su `127.0.0.1`. È una simulazione Node, non un emulatore del runtime Cloudflare né un server di produzione. Non utilizzare dati personali reali: la persistenza è ancora locale e il motore conversazionale è dimostrativo.

Stato delle attività, limiti e criteri per il prossimo sprint: [checkpoint Sprint 0](docs/SPRINT0.md).
