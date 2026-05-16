import { get, set, del, keys as idbKeys, createStore, type UseStore } from "idb-keyval";
import type { StorageAdapter } from "./types.js";
import { isServer } from "../utils/ssr.js";
import { sharedMemoryAdapter } from "./memory.js";

export interface IndexedDBAdapterOptions {
  dbName?: string;
  storeName?: string;
}

export function indexedDBAdapter(options: IndexedDBAdapterOptions = {}): StorageAdapter {
  if (isServer || typeof indexedDB === "undefined") return sharedMemoryAdapter;
  const dbName = options.dbName ?? "ucp-db";
  const storeName = options.storeName ?? "chats";
  let store: UseStore | undefined;
  try {
    store = createStore(dbName, storeName);
  } catch {
    return sharedMemoryAdapter;
  }

  return {
    async get(key) {
      const v = await get<string>(key, store);
      return v ?? null;
    },
    async set(key, value) {
      await set(key, value, store);
    },
    async remove(key) {
      await del(key, store);
    },
    async keys(prefix) {
      const all = await idbKeys(store);
      return all.filter((k): k is string => typeof k === "string" && k.startsWith(prefix));
    },
  };
}
