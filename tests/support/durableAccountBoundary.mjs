// SQLite integration harness for synthetic fixtures only. Not a real IdP,
// HTTP service, or production storage adapter. Uses actual DB transactions.
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { parseSyncCommand, parseRemoteEnvelope } from "../../src/domain/accountSyncContract.ts";

const digest = (token) => createHash("sha256").update(token).digest("hex");
const deny = (code) => ({ ok: false, code });
const freshMs = 5 * 60 * 1000;
const fixtureId = (s) => typeof s === "string" && /^fixture_[A-Za-z0-9_-]{1,55}$/.test(s);
export function openDurableAccountBoundary(path, now) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=1000;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)),
      generation INTEGER NOT NULL DEFAULT 1 CHECK(generation>=1)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL, reauthenticated_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS snapshots (
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      generation INTEGER NOT NULL, vault_id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>=1),
      envelope TEXT, deleted INTEGER NOT NULL DEFAULT 0 CHECK(deleted IN(0,1)),
      PRIMARY KEY(account_id,generation,vault_id),
      CHECK((deleted=0 AND envelope IS NOT NULL) OR (deleted=1 AND envelope IS NULL))
    ) STRICT;
  `);
  const transaction = (fn) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const r = fn();
      db.exec("COMMIT");
      return r;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  // Only test setup; no caller-facing account creation or credential issuance.
  function seed({ accounts, sessions }) {
    if (
      !accounts.every(fixtureId) ||
      !sessions.every((s) => fixtureId(s.accountId) && fixtureId(s.token))
    )
      throw Error("Synthetic fixtures only");
    transaction(() => {
      for (const id of accounts) run("INSERT INTO accounts(id) VALUES(?)", id);
      for (const s of sessions)
        run(
          "INSERT INTO sessions VALUES(?,?,?,?)",
          digest(s.token),
          s.accountId,
          s.expiresAt,
          s.reauthenticatedAt,
        );
    });
  }
  function dispatch(token, untrusted) {
    return transaction(() => {
      const stamp = now();
      if (!Number.isSafeInteger(stamp) || !fixtureId(token)) return deny("unauthenticated");
      const hash = digest(token);
      const account = get(
        `SELECT a.id,a.enabled,a.generation,s.reauthenticated_at
        FROM sessions s JOIN accounts a ON a.id=s.account_id
        WHERE s.token_hash=? AND s.expires_at>?`,
        hash,
        stamp,
      );
      if (!account) return deny("unauthenticated");
      const c = parseSyncCommand(untrusted);
      if (!c) return deny("invalid_request");
      const id = account.id;
      const status = () => ({
        ok: true,
        kind: "status",
        enabled: !!account.enabled,
        generation: account.generation,
      });
      if (c.action === "status") return status();
      if (c.action === "logout") {
        run("DELETE FROM sessions WHERE token_hash=?", hash);
        return { ok: true, kind: "logged_out" };
      }
      const fresh =
        account.reauthenticated_at <= stamp && stamp - account.reauthenticated_at <= freshMs;
      if (c.action === "delete-account") {
        if (!fresh) return deny("reauth_required");
        run("DELETE FROM accounts WHERE id=?", id); // cascades live sessions & snapshots
        return { ok: true, kind: "deleted" };
      }
      if (c.generation !== account.generation) return deny("conflict");
      if (c.action === "set-sync") {
        if (c.enabled === !!account.enabled) return status();
        if (c.enabled && !fresh) return deny("reauth_required");
        if (account.generation >= Number.MAX_SAFE_INTEGER - 1) return deny("limit");
        run(
          "UPDATE accounts SET enabled=?,generation=generation+1 WHERE id=?",
          Number(c.enabled),
          id,
        );
        if (!c.enabled) run("DELETE FROM snapshots WHERE account_id=?", id);
        return { ok: true, kind: "status", enabled: c.enabled, generation: account.generation + 1 };
      }
      if (!account.enabled) return deny("consent_required");
      const generation = account.generation;
      if (c.action === "list")
        return {
          ok: true,
          kind: "list",
          vaults: all(
            "SELECT vault_id AS vaultId,revision FROM snapshots WHERE account_id=? AND generation=? AND deleted=0 ORDER BY vault_id",
            id,
            generation,
          ).map((v) => ({ vaultId: v.vaultId, revision: v.revision })),
        };
      const vault = get(
        "SELECT revision,envelope,deleted FROM snapshots WHERE account_id=? AND generation=? AND vault_id=?",
        id,
        generation,
        c.vaultId,
      );
      if (c.action === "create") {
        if (vault) return deny("conflict");
        if (
          get(
            "SELECT count(*) AS n FROM snapshots WHERE account_id=? AND generation=?",
            id,
            generation,
          ).n >= 32
        )
          return deny("limit");
        run(
          "INSERT INTO snapshots(account_id,generation,vault_id,revision,envelope) VALUES(?,?,?,1,?)",
          id,
          generation,
          c.vaultId,
          JSON.stringify(c.envelope),
        );
        return { ok: true, kind: "written", vaultId: c.vaultId, revision: 1 };
      }
      if (!vault || vault.deleted) return deny("not_found");
      if (c.action === "read") {
        const env = parseRemoteEnvelope(JSON.parse(vault.envelope));
        if (!env) throw Error("Invalid stored envelope");
        return {
          ok: true,
          kind: "vault",
          vaultId: c.vaultId,
          revision: vault.revision,
          envelope: env,
        };
      }
      if (c.revision !== vault.revision) return deny("conflict");
      if (c.action === "delete-vault") {
        run(
          "UPDATE snapshots SET deleted=1,envelope=NULL WHERE account_id=? AND generation=? AND vault_id=? AND revision=?",
          id,
          generation,
          c.vaultId,
          c.revision,
        );
        return { ok: true, kind: "deleted" };
      }
      if (vault.revision >= Number.MAX_SAFE_INTEGER - 1) return deny("limit");
      run(
        "UPDATE snapshots SET revision=revision+1,envelope=? WHERE account_id=? AND generation=? AND vault_id=? AND revision=?",
        JSON.stringify(c.envelope),
        id,
        generation,
        c.vaultId,
        c.revision,
      );
      return { ok: true, kind: "written", vaultId: c.vaultId, revision: vault.revision + 1 };
    });
  }
  return { seed, dispatch, close: () => db.close() };
}
