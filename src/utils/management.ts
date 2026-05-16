import { resolveAdapter } from "../adapters/index.js";
import type { StorageOption } from "../types.js";

const DEFAULT_PREFIX = "ucp:";

export interface ManagementOptions {
  storage?: StorageOption;
  keyPrefix?: string;
}

export async function listChats(options: ManagementOptions = {}): Promise<string[]> {
  const adapter = resolveAdapter(options.storage);
  const prefix = options.keyPrefix ?? DEFAULT_PREFIX;
  if (!adapter.keys) return [];
  const keys = await adapter.keys(prefix);
  return keys.map((k) => k.slice(prefix.length)).filter((k) => k.length > 0);
}

export async function deleteChat(id: string, options: ManagementOptions = {}): Promise<void> {
  const adapter = resolveAdapter(options.storage);
  const prefix = options.keyPrefix ?? DEFAULT_PREFIX;
  await adapter.remove(`${prefix}${id}`);
}

export async function clearAllChats(options: ManagementOptions = {}): Promise<void> {
  const adapter = resolveAdapter(options.storage);
  const prefix = options.keyPrefix ?? DEFAULT_PREFIX;
  if (!adapter.keys) return;
  const keys = await adapter.keys(prefix);
  await Promise.all(keys.map((k) => adapter.remove(k)));
}
