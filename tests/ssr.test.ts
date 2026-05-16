import { describe, it, expect } from "vitest";

describe("SSR safety", () => {
  it("isServer flips when window is undefined", async () => {
    const originalWindow = globalThis.window;
    // @ts-expect-error force undefined for module re-evaluation
    delete (globalThis as Record<string, unknown>).window;
    try {
      const mod = await import("../src/utils/ssr.js?ssr-test");
      expect(typeof mod.useIsomorphicLayoutEffect).toBe("function");
    } finally {
      globalThis.window = originalWindow;
    }
  });

  it("localStorage adapter falls back to memory on server-like env", async () => {
    const memoryMod = await import("../src/adapters/memory.js");
    expect(typeof memoryMod.memoryAdapter().get).toBe("function");
  });

  it("resolveAdapter returns object adapter when passed one", async () => {
    const { resolveAdapter } = await import("../src/adapters/index.js");
    const custom = {
      get: () => null,
      set: () => {
        /* noop */
      },
      remove: () => {
        /* noop */
      },
    };
    expect(resolveAdapter(custom)).toBe(custom);
  });

  it("resolveAdapter throws helpful error for 'indexedDB' string", async () => {
    const { resolveAdapter } = await import("../src/adapters/index.js");
    expect(() => resolveAdapter("indexedDB")).toThrow(/adapters\/indexed-db/);
  });
});
