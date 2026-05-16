import { isServer } from "../utils/ssr.js";
import type { StorageAdapter } from "./types.js";
import { sharedMemoryAdapter } from "./memory.js";

export function sessionStorageAdapter(): StorageAdapter {
  if (isServer) return sharedMemoryAdapter;
  return {
    get(key) {
      try {
        return window.sessionStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      window.sessionStorage.setItem(key, value);
    },
    remove(key) {
      try {
        window.sessionStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    },
    keys(prefix) {
      const out: string[] = [];
      try {
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith(prefix)) out.push(k);
        }
      } catch {
        /* ignore */
      }
      return out;
    },
  };
}
