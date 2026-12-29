export const prompts = [
  "Cosa ti è rimasto di oggi?",
  "Dove hai trovato un po’ di calma?",
  "Cosa avresti voluto dire?",
  "Cosa vuoi portare con te domani?",
  "Cosa ti ha fatto sentire a casa?",
] as const;

export function promptFromHash(hash: string) {
  return prompts.find((_, i) => hash === "spunto-" + i);
}
