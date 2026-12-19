import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["src/**/*.test.ts"],
    alias: { "server-only": path.resolve(import.meta.dirname, "src/test/server-only-stub.ts") },
    environment: "node",
    testTimeout: 30_000,
    server: { deps: { inline: ["server-only"] } },
  },
});
