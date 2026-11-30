import { defineConfig } from "vitest/config";

// Same `@/` alias as tsconfig, for generated shadcn code that logic tests reach through a slice's index.
export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: { include: ["src/**/*.test.ts"] },
});
