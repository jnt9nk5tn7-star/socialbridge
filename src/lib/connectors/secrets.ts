import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Tokens of connected profiles are encrypted before they reach the database (AES-256-GCM).
 * TOKEN_ENCRYPTION_KEY is 32 random bytes in base64: `openssl rand -base64 32`.
 */
function key(env: NodeJS.ProcessEnv = process.env): Buffer {
  const raw = env.TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("Chybí TOKEN_ENCRYPTION_KEY (openssl rand -base64 32).");
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY musí mít 32 bajtů v base64.");
  return buf;
}

export function encryptSecret(plain: string, env?: NodeJS.ProcessEnv): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(env), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), ct.toString("base64")].join(":");
}

export function decryptSecret(sealed: string, env?: NodeJS.ProcessEnv): string {
  const [version, iv, tag, ct] = sealed.split(":");
  if (version !== "v1" || !iv || !tag || ct === undefined) throw new Error("Neznámý formát zašifrovaného tokenu.");
  const decipher = createDecipheriv("aes-256-gcm", key(env), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64")), decipher.final()]).toString("utf8");
}
