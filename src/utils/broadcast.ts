import { isServer } from "./ssr.js";

export interface BroadcastEnvelope {
  type: "messages";
  v: number;
  payload: string;
  origin: string;
}

export interface BroadcastBus {
  post(payload: string): void;
  subscribe(handler: (payload: string) => void): () => void;
  close(): void;
}

export function createBroadcast(channelName: string, storageKey: string): BroadcastBus {
  if (isServer) {
    return {
      post() {
        /* noop */
      },
      subscribe() {
        return () => {
          /* noop */
        };
      },
      close() {
        /* noop */
      },
    };
  }

  const origin = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const handlers = new Set<(payload: string) => void>();

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      bc = new BroadcastChannel(channelName);
      bc.onmessage = (event) => {
        const data = event.data as BroadcastEnvelope | null;
        if (!data || data.type !== "messages" || data.origin === origin) return;
        for (const h of handlers) h(data.payload);
      };
    } catch {
      bc = null;
    }
  }

  const storageListener = (event: StorageEvent) => {
    if (event.key !== storageKey || event.newValue == null) return;
    for (const h of handlers) h(event.newValue);
  };

  if (!bc) {
    window.addEventListener("storage", storageListener);
  }

  return {
    post(payload) {
      if (bc) {
        const envelope: BroadcastEnvelope = {
          type: "messages",
          v: 1,
          payload,
          origin,
        };
        try {
          bc.postMessage(envelope);
        } catch {
          /* ignore */
        }
      }
    },
    subscribe(handler) {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },
    close() {
      handlers.clear();
      if (bc) {
        try {
          bc.close();
        } catch {
          /* ignore */
        }
        bc = null;
      } else {
        window.removeEventListener("storage", storageListener);
      }
    },
  };
}
