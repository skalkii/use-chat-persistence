import type { StorageAdapter } from "./types.js";

export function memoryAdapter(): StorageAdapter {
  const store = new Map<string, string>();
  return {
    get(key) {
      return store.get(key) ?? null;
    },
    set(key, value) {
      store.set(key, value);
    },
    remove(key) {
      store.delete(key);
    },
    keys(prefix) {
      const out: string[] = [];
      for (const k of store.keys()) {
        if (k.startsWith(prefix)) out.push(k);
      }
      return out;
    },
  };
}

export const sharedMemoryAdapter: StorageAdapter = memoryAdapter();
