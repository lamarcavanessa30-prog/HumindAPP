// Serialize cooperating app instances in this origin. Never fall back to an
// unlocked read/modify/write in a browser that cannot provide Web Locks.
export async function withLocalWriteLock<T>(key: string, commit: () => T | Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks;
  if (!locks) return Promise.reject(new Error("Blocco di sicurezza locale non disponibile"));
  return await locks.request("humind.write." + key, async () => commit());
}
