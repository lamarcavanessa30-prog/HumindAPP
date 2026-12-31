import { parseRemoteEnvelope, type RemoteVaultEnvelope } from "./accountSyncContract";

// Unwired client-side envelope primitive. Callers must first select only explicitly
// sync-authorized vault content; this primitive never reads the vault or network.
export type RemoteVaultBinding = {
  accountId: string;
  vaultId: string;
  generation: number;
  revision: number;
};
const encoder = new TextEncoder();
const maxPlainBytes = 2 * 1024 * 1024 - 16;
const id = (v: unknown) => typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const counter = (v: unknown) =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 1 && v < Number.MAX_SAFE_INTEGER;
function context(binding: RemoteVaultBinding) {
  if (
    !id(binding.accountId) ||
    !id(binding.vaultId) ||
    !counter(binding.generation) ||
    !counter(binding.revision)
  )
    throw Error("Contesto vault non valido");
  // Fixed ordered encoding, authenticated but not stored in ciphertext.
  return encoder.encode(
    JSON.stringify([
      "account-vault-v1",
      binding.accountId,
      binding.vaultId,
      binding.generation,
      binding.revision,
    ]),
  );
}
const b64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function keyFor(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  if (typeof passphrase !== "string" || passphrase.length < 12 || passphrase.length > 1024)
    throw Error("Frase di protezione non valida");
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function sealRemoteSnapshot(input: {
  binding: RemoteVaultBinding;
  passphrase: string;
  plaintext: Uint8Array;
}): Promise<RemoteVaultEnvelope> {
  const additionalData = context(input.binding);
  if (
    !(input.plaintext instanceof Uint8Array) ||
    !input.plaintext.length ||
    input.plaintext.length > maxPlainBytes
  )
    throw Error("Snapshot non valido");
  // Copy before asynchronous work; fresh salt and nonce on every snapshot.
  const plaintext = new Uint8Array(input.plaintext);
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const key = await keyFor(input.passphrase, salt);
    const encrypted = new Uint8Array(
      await crypto.subtle.encrypt(
        {
          name: "AES-GCM",
          iv: nonce,
          additionalData,
          tagLength: 128,
        },
        key,
        plaintext,
      ),
    );
    const envelope: RemoteVaultEnvelope = {
      format: "account-vault-v1",
      salt: b64(salt),
      nonce: b64(nonce),
      ciphertext: b64(encrypted),
    };
    if (!parseRemoteEnvelope(envelope)) throw Error("Envelope non valido");
    return envelope;
  } finally {
    plaintext.fill(0);
  }
}

export async function openRemoteSnapshot(input: {
  binding: RemoteVaultBinding;
  passphrase: string;
  envelope: unknown;
}): Promise<Uint8Array> {
  const additionalData = context(input.binding);
  const envelope = parseRemoteEnvelope(input.envelope);
  if (!envelope) throw Error("Snapshot non valido");
  try {
    const key = await keyFor(input.passphrase, unb64(envelope.salt));
    const plaintext = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: unb64(envelope.nonce),
          additionalData,
          tagLength: 128,
        },
        key,
        unb64(envelope.ciphertext),
      ),
    );
    if (!plaintext.length || plaintext.length > maxPlainBytes) throw Error("Snapshot non valido");
    return plaintext;
  } catch {
    // No password oracle, plaintext fallback or raw provider errors.
    throw Error("Impossibile aprire lo snapshot");
  }
}
