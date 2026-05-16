import type { UIMessage } from "@ai-sdk/react";
import type { StorageAdapter } from "./adapters/types.js";

export type { StorageAdapter };

export type StorageOption =
  | "localStorage"
  | "sessionStorage"
  | "indexedDB"
  | "memory"
  | StorageAdapter;

export interface UseChatPersistenceOptions<M extends UIMessage = UIMessage> {
  id: string;
  storage?: StorageOption;
  maxMessages?: number;
  debounceMs?: number;
  syncAcrossTabs?: boolean;
  keyPrefix?: string;
  onLoadError?: (error: Error, rawValue: unknown) => M[] | undefined;
  onWriteError?: (error: Error) => void;
  onLoad?: (messages: M[]) => void;
  disabled?: boolean;
}

export interface UseChatPersistenceResult {
  isLoading: boolean;
  isHydrated: boolean;
  clear: () => Promise<void>;
  flush: () => Promise<void>;
  error: Error | null;
}

export interface PersistedChat<M extends UIMessage = UIMessage> {
  v: number;
  id: string;
  messages: M[];
  updatedAt: number;
}
