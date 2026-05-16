import { isServer } from "../utils/ssr.js";
import type { StorageAdapter } from "./types.js";
import { sharedMemoryAdapter } from "./memory.js";

export function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === "QuotaExceededError" ||
    e.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    e.code === 22 ||
    e.code === 1014
  );
}

export function localStorageAdapter(): StorageAdapter {
  if (isServer) return sharedMemoryAdapter;
  return {
    get(key) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      window.localStorage.setItem(key, value);
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    },
    keys(prefix) {
      const out: string[] = [];
      try {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(prefix)) out.push(k);
        }
      } catch {
        /* ignore */
      }
      return out;
    },
  };
}
