import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "./secrets";

const env = { TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64") } as unknown as NodeJS.ProcessEnv;

describe("token encryption", () => {
  it("round-trips and never stores the plain token", () => {
    const sealed = encryptSecret("EAAB-secret", env);
    expect(sealed).not.toContain("EAAB");
    expect(decryptSecret(sealed, env)).toBe("EAAB-secret");
    expect(encryptSecret("EAAB-secret", env)).not.toBe(sealed);
  });

  it("detects tampering", () => {
    const [v, iv, tag, ct] = encryptSecret("x", env).split(":");
    const flipped = Buffer.from(ct, "base64");
    flipped[0] ^= 1;
    expect(() => decryptSecret([v, iv, tag, flipped.toString("base64")].join(":"), env)).toThrow();
  });
});
