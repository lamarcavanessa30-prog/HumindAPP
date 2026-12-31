// Proposed remote sync protocol, NOT connected to the app or any provider.
// The server accepts opaque ciphertext only, after authentication and explicit
// sync consent. Format validation does not establish that encryption took place.
export type RemoteVaultEnvelope = {
  format: "account-vault-v1";
  salt: string;
  nonce: string;
  ciphertext: string;
};
export type SyncCommand =
  | { action: "status" }
  | { action: "logout" }
  | { action: "set-sync"; enabled: boolean; generation: number; confirmed: true }
  | { action: "list"; generation: number }
  | { action: "read"; generation: number; vaultId: string }
  | { action: "create"; generation: number; vaultId: string; envelope: RemoteVaultEnvelope }
  | {
      action: "replace";
      generation: number;
      vaultId: string;
      revision: number;
      envelope: RemoteVaultEnvelope;
    }
  | {
      action: "delete-vault";
      generation: number;
      vaultId: string;
      revision: number;
      confirmed: true;
    }
  | { action: "delete-account"; confirmed: true };
type ErrorCode =
  | "unauthenticated"
  | "invalid_request"
  | "consent_required"
  | "conflict"
  | "not_found"
  | "reauth_required"
  | "limit";
export type SyncResult =
  | { ok: false; code: ErrorCode }
  | { ok: true; kind: "status"; enabled: boolean; generation: number }
  | { ok: true; kind: "list"; vaults: { vaultId: string; revision: number }[] }
  | { ok: true; kind: "vault"; vaultId: string; revision: number; envelope: RemoteVaultEnvelope }
  | { ok: true; kind: "written"; vaultId: string; revision: number }
  | { ok: true; kind: "deleted" | "logged_out" };

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const keys = (v: Record<string, unknown>, expected: string[]) => {
  const actual = Object.keys(v);
  return actual.length === expected.length && expected.every((key) => Object.hasOwn(v, key));
};
const counter = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 1 && v < Number.MAX_SAFE_INTEGER;
const vaultId = (v: unknown): v is string =>
  typeof v === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(v);
function base64Length(v: unknown, min: number, max: number): boolean {
  if (
    typeof v !== "string" ||
    v.length > 4 * Math.ceil(max / 3) ||
    v.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(v)
  )
    return false;
  try {
    const bytes = atob(v);
    return bytes.length >= min && bytes.length <= max && btoa(bytes) === v;
  } catch {
    return false;
  }
}
export function parseRemoteEnvelope(value: unknown): RemoteVaultEnvelope | null {
  if (
    !isObject(value) ||
    !keys(value, ["format", "salt", "nonce", "ciphertext"]) ||
    value.format !== "account-vault-v1" ||
    !base64Length(value.salt, 16, 16) ||
    !base64Length(value.nonce, 12, 12) ||
    !base64Length(value.ciphertext, 16, 2 * 1024 * 1024)
  )
    return null;
  return {
    format: value.format,
    salt: value.salt as string,
    nonce: value.nonce as string,
    ciphertext: value.ciphertext as string,
  };
}
// No client accountId/ownerId/role/consent flag in read/write commands.
// Exact field allow-list; parse untrusted JSON only, never spread arbitrary data.
export function parseSyncCommand(value: unknown): SyncCommand | null {
  if (!isObject(value)) return null;
  const action = value.action;
  if (action === "status" || action === "logout")
    return keys(value, ["action"]) ? { action } : null;
  if (action === "delete-account")
    return keys(value, ["action", "confirmed"]) && value.confirmed === true
      ? { action, confirmed: true }
      : null;
  if (!counter(value.generation)) return null;
  const generation = value.generation;
  if (action === "set-sync")
    return keys(value, ["action", "enabled", "generation", "confirmed"]) &&
      typeof value.enabled === "boolean" &&
      value.confirmed === true
      ? { action, enabled: value.enabled, generation, confirmed: true }
      : null;
  if (action === "list")
    return keys(value, ["action", "generation"]) ? { action, generation } : null;
  if (!vaultId(value.vaultId)) return null;
  if (action === "read")
    return keys(value, ["action", "generation", "vaultId"])
      ? { action, generation, vaultId: value.vaultId }
      : null;
  if (action === "create" && keys(value, ["action", "generation", "vaultId", "envelope"])) {
    const envelope = parseRemoteEnvelope(value.envelope);
    return envelope ? { action, generation, vaultId: value.vaultId, envelope } : null;
  }
  if (!counter(value.revision)) return null;
  if (
    action === "replace" &&
    keys(value, ["action", "generation", "vaultId", "revision", "envelope"])
  ) {
    const envelope = parseRemoteEnvelope(value.envelope);
    return envelope
      ? { action, generation, vaultId: value.vaultId, revision: value.revision, envelope }
      : null;
  }
  if (
    action === "delete-vault" &&
    keys(value, ["action", "generation", "vaultId", "revision", "confirmed"]) &&
    value.confirmed === true
  )
    return {
      action,
      generation,
      vaultId: value.vaultId,
      revision: value.revision,
      confirmed: true,
    };
  return null;
}
