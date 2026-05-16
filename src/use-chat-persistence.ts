import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UIMessage, UseChatHelpers } from "@ai-sdk/react";
import type {
  PersistedChat,
  UseChatPersistenceOptions,
  UseChatPersistenceResult,
} from "./types.js";
import { SCHEMA_VERSION } from "./version.js";
import { resolveAdapter } from "./adapters/index.js";
import { isQuotaError, localStorageAdapter } from "./adapters/local-storage.js";
import { safeParse, safeStringify } from "./utils/safe-json.js";
import { trimMessages } from "./utils/trim.js";
import { debounce } from "./utils/debounce.js";
import { createBroadcast } from "./utils/broadcast.js";
import { isServer } from "./utils/ssr.js";

const DEFAULT_PREFIX = "ucp:";
const DEFAULT_MAX = 200;
const DEFAULT_DEBOUNCE = 300;
const TRIM_RATIO = 0.25;

export function usePersistentChat<M extends UIMessage = UIMessage>(
  chat: UseChatHelpers<M>,
  options: UseChatPersistenceOptions<M>,
): UseChatPersistenceResult {
  const {
    id,
    storage,
    maxMessages = DEFAULT_MAX,
    debounceMs = DEFAULT_DEBOUNCE,
    syncAcrossTabs = true,
    keyPrefix = DEFAULT_PREFIX,
    onLoadError,
    onWriteError,
    onLoad,
    disabled = false,
  } = options;

  const storageKey = `${keyPrefix}${id}`;
  const adapter = useMemo(() => resolveAdapter(storage), [storage]);

  const [isLoading, setIsLoading] = useState(!disabled);
  const [isHydrated, setIsHydrated] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const chatRef = useRef(chat);
  chatRef.current = chat;

  const optionsRef = useRef({ onLoadError, onWriteError, onLoad });
  optionsRef.current = { onLoadError, onWriteError, onLoad };

  const writeMessages = useCallback(
    async (messages: M[]): Promise<void> => {
      if (disabled) return;
      let toWrite = trimMessages(messages, maxMessages);
      const envelope: PersistedChat<M> = {
        v: SCHEMA_VERSION,
        id,
        messages: toWrite,
        updatedAt: Date.now(),
      };
      let serialized = safeStringify(envelope);
      try {
        await adapter.set(storageKey, serialized);
        setError(null);
      } catch (e) {
        if (isQuotaError(e) && toWrite.length > 1) {
          const cut = Math.max(1, Math.floor(toWrite.length * TRIM_RATIO));
          toWrite = trimMessages(toWrite.slice(cut), maxMessages);
          const retry: PersistedChat<M> = {
            v: SCHEMA_VERSION,
            id,
            messages: toWrite,
            updatedAt: Date.now(),
          };
          serialized = safeStringify(retry);
          try {
            await adapter.set(storageKey, serialized);
            setError(null);
            return;
          } catch (e2) {
            const err = e2 as Error;
            setError(err);
            optionsRef.current.onWriteError?.(err);
            return;
          }
        }
        const err = e as Error;
        setError(err);
        optionsRef.current.onWriteError?.(err);
      }
    },
    [adapter, disabled, id, maxMessages, storageKey],
  );

  const writeRef = useRef(writeMessages);
  writeRef.current = writeMessages;

  const debouncedWrite = useMemo(
    () =>
      debounce<[M[]]>((messages) => {
        void writeRef.current(messages);
      }, debounceMs),
    [debounceMs],
  );

  const broadcast = useMemo(() => {
    if (disabled || !syncAcrossTabs) return null;
    return createBroadcast(`${keyPrefix}${id}`, storageKey);
  }, [disabled, syncAcrossTabs, keyPrefix, id, storageKey]);

  const hydratedRef = useRef(false);

  useEffect(() => {
    if (disabled) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const raw = await adapter.get(storageKey);
        if (cancelled) return;
        const parsed = safeParse<PersistedChat<M>>(raw);
        if (!parsed.ok) {
          if (raw != null) {
            const recovered = optionsRef.current.onLoadError?.(parsed.error, parsed.raw);
            if (recovered && recovered.length > 0 && chatRef.current.messages.length === 0) {
              chatRef.current.setMessages(recovered);
              setIsHydrated(true);
              optionsRef.current.onLoad?.(recovered);
            }
          }
          setIsLoading(false);
          return;
        }
        const env = parsed.value;
        if (!env || env.v !== SCHEMA_VERSION || !Array.isArray(env.messages)) {
          setIsLoading(false);
          return;
        }
        if (env.messages.length > 0 && chatRef.current.messages.length === 0) {
          chatRef.current.setMessages(env.messages);
          setIsHydrated(true);
          hydratedRef.current = true;
          optionsRef.current.onLoad?.(env.messages);
        }
      } catch (e) {
        if (!cancelled) setError(e as Error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [adapter, storageKey, disabled]);

  const lastSerializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (disabled) return;
    if (chat.status === "streaming" || chat.status === "submitted") return;
    const serialized = safeStringify(chat.messages);
    if (serialized === lastSerializedRef.current) return;
    lastSerializedRef.current = serialized;
    if (chat.messages.length === 0) {
      debouncedWrite.cancel();
      void adapter.remove(storageKey);
      return;
    }
    debouncedWrite(chat.messages);
  }, [chat.messages, chat.status, adapter, storageKey, disabled, debouncedWrite]);

  useEffect(() => {
    if (!broadcast) return;
    const inboundDebounced = debounce<[string]>((payload) => {
      const parsed = safeParse<PersistedChat<M>>(payload);
      if (!parsed.ok) return;
      const env = parsed.value;
      if (!env || env.v !== SCHEMA_VERSION || !Array.isArray(env.messages)) return;
      const currentSerialized = safeStringify(chatRef.current.messages);
      const incomingSerialized = safeStringify(env.messages);
      if (currentSerialized === incomingSerialized) return;
      lastSerializedRef.current = incomingSerialized;
      chatRef.current.setMessages(env.messages);
    }, 50);
    const unsubscribe = broadcast.subscribe((payload) => {
      inboundDebounced(payload);
    });
    return () => {
      unsubscribe();
      inboundDebounced.cancel();
    };
  }, [broadcast]);

  useEffect(() => {
    if (!broadcast) return;
    if (disabled) return;
    if (chat.status === "streaming" || chat.status === "submitted") return;
    if (chat.messages.length === 0) return;
    const envelope: PersistedChat<M> = {
      v: SCHEMA_VERSION,
      id,
      messages: trimMessages(chat.messages, maxMessages),
      updatedAt: Date.now(),
    };
    broadcast.post(safeStringify(envelope));
  }, [chat.messages, chat.status, broadcast, disabled, id, maxMessages]);

  useEffect(() => {
    if (isServer || disabled) return;
    const handler = () => {
      try {
        debouncedWrite.cancel();
        const envelope: PersistedChat<M> = {
          v: SCHEMA_VERSION,
          id,
          messages: trimMessages(chatRef.current.messages, maxMessages),
          updatedAt: Date.now(),
        };
        const serialized = safeStringify(envelope);
        const ls = localStorageAdapter();
        const result = ls.set(storageKey, serialized);
        if (result && typeof (result as Promise<void>).then === "function") {
          /* async adapter — best effort, swallow */
        }
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => {
      window.removeEventListener("beforeunload", handler);
    };
  }, [disabled, id, maxMessages, storageKey, debouncedWrite]);

  useEffect(() => {
    return () => {
      debouncedWrite.flush();
      broadcast?.close();
    };
  }, [debouncedWrite, broadcast]);

  const clear = useCallback(async () => {
    debouncedWrite.cancel();
    lastSerializedRef.current = null;
    try {
      await adapter.remove(storageKey);
      chatRef.current.setMessages([]);
      setError(null);
      setIsHydrated(false);
    } catch (e) {
      const err = e as Error;
      setError(err);
      throw err;
    }
  }, [adapter, storageKey, debouncedWrite]);

  const flush = useCallback(async () => {
    debouncedWrite.cancel();
    await writeRef.current(chatRef.current.messages);
  }, [debouncedWrite]);

  return { isLoading, isHydrated, clear, flush, error };
}
