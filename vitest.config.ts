import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    server: { deps: { inline: ["next-intl"] } },
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["./tests/fixtures/intl-unit.ts"],
  },
});
