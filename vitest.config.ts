import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: [
        "src/**/*.test.ts",
        "src/version.ts",
        "src/index.ts",
        "src/types.ts",
        "src/adapters/types.ts",
        "src/adapters/indexed-db.ts",
      ],
    },
  },
});
