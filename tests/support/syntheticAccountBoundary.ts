// Reference state machine for tests ONLY. No HTTP, passwords, IdP, cookies,
// production authentication, durable storage, or app import. The seed contains
// fabricated sessions from a hypothetical trusted server identity provider.
import {
  parseSyncCommand,
  type RemoteVaultEnvelope,
  type SyncResult,
} from "../../src/domain/accountSyncContract";
type Session = { token: string; accountId: string; expiresAt: number; reauthenticatedAt: number };
type Vault = { revision: number; envelope: RemoteVaultEnvelope };
type Account = {
  enabled: boolean;
  generation: number;
  vaults: Map<string, Vault>;
  deletedVaults: Set<string>;
};
const deny = (code: Extract<SyncResult, { ok: false }>["code"]): SyncResult => ({
  ok: false,
  code,
});
const maxVaultIds = 32; // test ceiling, not product pricing or final quota
const freshMs = 5 * 60 * 1000;

export function createSyntheticAccountBoundary(seed: {
  accounts: string[];
  sessions: Session[];
  now: () => number;
}) {
  const accounts = new Map<string, Account>(
    seed.accounts.map((id) => [
      id,
      {
        enabled: false,
        generation: 1,
        vaults: new Map(),
        deletedVaults: new Set(),
      },
    ]),
  );
  const sessions = new Map(seed.sessions.map((s) => [s.token, { ...s }]));
  // All guards and mutation occur synchronously together. A future adapter
  // must implement equivalent authorization + mutation atomically in its DB
  // transaction; this prototype cannot demonstrate real database isolation.
  function dispatch(token: unknown, untrusted: unknown): SyncResult {
    const now = seed.now();
    const session = typeof token === "string" ? sessions.get(token) : undefined;
    const account = session ? accounts.get(session.accountId) : undefined;
    if (
      !session ||
      !account ||
      !Number.isFinite(now) ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= now
    )
      return deny("unauthenticated");
    const c = parseSyncCommand(untrusted);
    if (!c) return deny("invalid_request");
    if (c.action === "status")
      return { ok: true, kind: "status", enabled: account.enabled, generation: account.generation };
    if (c.action === "logout") {
      sessions.delete(session.token);
      return { ok: true, kind: "logged_out" };
    }
    const fresh =
      Number.isFinite(session.reauthenticatedAt) &&
      session.reauthenticatedAt <= now &&
      now - session.reauthenticatedAt <= freshMs;
    if (c.action === "delete-account") {
      if (!fresh) return deny("reauth_required");
      accounts.delete(session.accountId);
      for (const [key, s] of sessions) if (s.accountId === session.accountId) sessions.delete(key);
      account.vaults.clear();
      account.deletedVaults.clear();
      return { ok: true, kind: "deleted" };
    }
    if (c.generation !== account.generation) return deny("conflict");
    if (c.action === "set-sync") {
      if (c.enabled === account.enabled)
        return {
          ok: true,
          kind: "status",
          enabled: account.enabled,
          generation: account.generation,
        };
      // Enabling storage requires recent authentication. Revocation is allowed
      // without it; disabling explicitly erases the live remote snapshots.
      if (c.enabled && !fresh) return deny("reauth_required");
      if (account.generation >= Number.MAX_SAFE_INTEGER - 1) return deny("limit");
      account.generation++;
      account.enabled = c.enabled;
      if (!c.enabled) {
        account.vaults.clear();
        account.deletedVaults.clear();
      }
      return { ok: true, kind: "status", enabled: account.enabled, generation: account.generation };
    }
    if (!account.enabled) return deny("consent_required");
    if (c.action === "list")
      return {
        ok: true,
        kind: "list",
        vaults: [...account.vaults].map(([vaultId, v]) => ({ vaultId, revision: v.revision })),
      };
    // Scope every lookup to the verified session's account, never the request.
    const vault = account.vaults.get(c.vaultId);
    if (c.action === "create") {
      if (vault || account.deletedVaults.has(c.vaultId)) return deny("conflict");
      if (account.vaults.size + account.deletedVaults.size >= maxVaultIds) return deny("limit");
      account.vaults.set(c.vaultId, { revision: 1, envelope: structuredClone(c.envelope) });
      return { ok: true, kind: "written", vaultId: c.vaultId, revision: 1 };
    }
    if (!vault) return deny("not_found"); // identical for other account or nonexistent ID
    if (c.action === "read")
      return {
        ok: true,
        kind: "vault",
        vaultId: c.vaultId,
        revision: vault.revision,
        envelope: structuredClone(vault.envelope),
      };
    if (c.revision !== vault.revision) return deny("conflict");
    if (c.action === "delete-vault") {
      account.vaults.delete(c.vaultId);
      account.deletedVaults.add(c.vaultId); // prevent stale create resurrection in this generation
      return { ok: true, kind: "deleted" };
    }
    if (vault.revision >= Number.MAX_SAFE_INTEGER - 1) return deny("limit");
    vault.revision++;
    vault.envelope = structuredClone(c.envelope);
    return { ok: true, kind: "written", vaultId: c.vaultId, revision: vault.revision };
  }
  return { dispatch };
}
