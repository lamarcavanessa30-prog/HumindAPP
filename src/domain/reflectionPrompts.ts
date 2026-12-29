export const prompts = [
  "Cosa hai in mente?",
  "Come stai, davvero?",
  "Cosa avresti voluto dire?",
  "Cosa vuoi portare con te domani?",
  "Cosa ti ha fatto sentire a casa?",
] as const;

export function promptFromHash(hash: string) {
  return prompts.find((_, i) => hash === "spunto-" + i);
}

export function nextOpening(previous: string | null) {
  return previous === "0" ? 1 : 0;
}

// A document can mount Home repeatedly, including in React Strict Mode.
let opening: number | undefined;
export function documentOpening() {
  if (opening !== undefined) return opening;
  try {
    const key = "humind.ui.opening";
    opening = nextOpening(localStorage.getItem(key));
    localStorage.setItem(key, String(opening));
  } catch {
    opening ??= 0;
  }
  return opening;
}
