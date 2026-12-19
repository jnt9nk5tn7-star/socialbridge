import type { Db } from "@/lib/db/types";
import type { SecretStore } from "../ports";

/** Secrets in Supabase Vault of the control plane project. */
export function vaultSecrets(db: Db): SecretStore {
  return {
    async get(name) {
      const rows = await db.query<{ value: string }>(
        "select decrypted_secret as value from vault.decrypted_secrets where name = $1 limit 1",
        [name],
      );
      return rows[0]?.value ?? null;
    },
    async put(name, value, description) {
      const rows = await db.query<{ id: string }>("select id::text as id from vault.secrets where name = $1", [name]);
      if (rows[0]) {
        await db.query("select vault.update_secret($1::uuid, $2)", [rows[0].id, value]);
      } else {
        await db.query("select vault.create_secret($1, $2, $3)", [value, name, description ?? null]);
      }
    },
    async deleteByPrefix(prefix) {
      await db.query("delete from vault.secrets where name like $1 || '%'", [prefix]);
    },
  };
}

/** For tests and local development without Vault. */
export function memorySecrets(): SecretStore & { all(): Map<string, string> } {
  const store = new Map<string, string>();
  return {
    all: () => store,
    async get(name) {
      return store.get(name) ?? null;
    },
    async put(name, value) {
      store.set(name, value);
    },
    async deleteByPrefix(prefix) {
      for (const key of [...store.keys()]) if (key.startsWith(prefix)) store.delete(key);
    },
  };
}
