import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@autera/core": fileURLToPath(new URL("./packages/core/src/index.ts", import.meta.url)),
      "@autera/security": fileURLToPath(new URL("./packages/security/src/index.ts", import.meta.url)),
      "@autera/evolution": fileURLToPath(new URL("./packages/evolution/src/index.ts", import.meta.url)),
      "@autera/ai-gateway": fileURLToPath(new URL("./packages/ai-gateway/src/index.ts", import.meta.url))
    }
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"], coverage: { reporter: ["text", "json-summary"] } }
});
