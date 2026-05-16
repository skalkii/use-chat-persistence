import type { StorageAdapter } from "./types.js";
import { localStorageAdapter } from "./local-storage.js";
import { sessionStorageAdapter } from "./session-storage.js";
import { memoryAdapter, sharedMemoryAdapter } from "./memory.js";
import type { StorageOption } from "../types.js";
import { isServer } from "../utils/ssr.js";

export { localStorageAdapter, sessionStorageAdapter, memoryAdapter, sharedMemoryAdapter };
export type { StorageAdapter };

export function resolveAdapter(storage: StorageOption | undefined): StorageAdapter {
  if (storage && typeof storage === "object") return storage;
  switch (storage) {
    case "sessionStorage":
      return sessionStorageAdapter();
    case "indexedDB":
      throw new Error(
        "[use-chat-persistence] To use IndexedDB, import `indexedDBAdapter` from '@USER_SCOPE/use-chat-persistence/adapters/indexed-db' and pass the instance as `storage`.",
      );
    case "memory":
      return sharedMemoryAdapter;
    case "localStorage":
    case undefined:
    default:
      return isServer ? sharedMemoryAdapter : localStorageAdapter();
  }
}
