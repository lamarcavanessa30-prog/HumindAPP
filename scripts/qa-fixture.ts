import { openVault } from "../src/domain/thoughtVault";
import { createThought } from "../src/domain/thoughts";

const button = document.querySelector<HTMLButtonElement>("#create")!;
const status = document.querySelector<HTMLElement>("#status")!;
const id = "qa-mappa-" + crypto.randomUUID().slice(0, 12);
const password = "humind-fixture-only-3012";

button.addEventListener("click", async () => {
  button.disabled = true;
  try {
    if (location.hostname !== "127.0.0.1") throw new Error("Solo loopback");
    const vault = await openVault(localStorage, id, password, true);
    const rows = [
      ["2026-12-12T10:00:00Z", "Fixture: al lavoro ho pianificato un progetto. Ho dormito bene."],
      ["2026-12-27T10:00:00Z", "Fixture: in ufficio ho organizzato un progetto. Vorrei riposarmi."],
      ["2026-12-29T10:00:00Z", "Fixture esclusa: lavoro, progetto e sonno."],
    ];
    await vault.save(
      rows.map(([date, text], i) => ({
        ...createThought({ text, source: "capture", tags: ["QA sintetico"] }, new Date(date)),
        analysisAllowed: i < 2,
        memoryAllowed: false,
        reportExcluded: i === 2,
      })),
    );
    status.textContent =
      "Archivio sintetico cifrato creato. Nome: " +
      id +
      " · Frase di prova: " +
      password +
      ". Apri il Profilo e seleziona questo vault.";
  } catch {
    status.textContent = "Creazione non confermata. Nessuna sovrascrittura di archivi esistenti.";
  }
});
