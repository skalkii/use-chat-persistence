import { describe, it, expect, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { usePersistentChat } from "../src/use-chat-persistence.js";
import { useMockChat, makeMessage } from "./helpers.js";
import { SCHEMA_VERSION } from "../src/version.js";
import type { UIMessage } from "@ai-sdk/react";

function seed(id: string, messages: UIMessage[]) {
  localStorage.setItem(
    `ucp:${id}`,
    JSON.stringify({ v: SCHEMA_VERSION, id, messages, updatedAt: Date.now() }),
  );
}

describe("usePersistentChat", () => {
  it("persists messages when status is ready", async () => {
    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t1", debounceMs: 10 });
      return { mock, p };
    });

    act(() => {
      result.current.mock.helpers.setMessages([makeMessage("1", "user", "hi")]);
    });

    await waitFor(() => {
      const stored = localStorage.getItem("ucp:t1");
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored!);
      expect(parsed.messages).toHaveLength(1);
    });
  });

  it("does not persist while status is streaming", async () => {
    const { result } = renderHook(() => {
      const mock = useMockChat([], "streaming");
      const p = usePersistentChat(mock.helpers, { id: "t2", debounceMs: 10 });
      return { mock, p };
    });

    act(() => {
      result.current.mock.helpers.setMessages([makeMessage("1", "assistant", "...")]);
    });

    await new Promise((r) => setTimeout(r, 50));
    expect(localStorage.getItem("ucp:t2")).toBeNull();
  });

  it("hydrates messages on mount from storage", async () => {
    seed("t3", [makeMessage("a", "user", "stored msg")]);

    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t3", debounceMs: 10 });
      return { mock, p };
    });

    await waitFor(() => {
      expect(result.current.mock.helpers.messages).toHaveLength(1);
      expect(result.current.p.isHydrated).toBe(true);
    });
  });

  it("does nothing when disabled", async () => {
    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t4", disabled: true, debounceMs: 10 });
      return { mock, p };
    });

    act(() => {
      result.current.mock.helpers.setMessages([makeMessage("1", "user", "hi")]);
    });
    await new Promise((r) => setTimeout(r, 50));
    expect(localStorage.getItem("ucp:t4")).toBeNull();
    expect(result.current.p.isLoading).toBe(false);
  });

  it("clear() removes data and resets messages", async () => {
    seed("t5", [makeMessage("a", "user", "x")]);

    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t5", debounceMs: 10 });
      return { mock, p };
    });

    await waitFor(() => expect(result.current.mock.helpers.messages).toHaveLength(1));

    await act(async () => {
      await result.current.p.clear();
    });

    expect(localStorage.getItem("ucp:t5")).toBeNull();
    expect(result.current.mock.helpers.messages).toHaveLength(0);
  });

  it("flush() writes immediately", async () => {
    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t6", debounceMs: 5000 });
      return { mock, p };
    });

    act(() => {
      result.current.mock.helpers.setMessages([makeMessage("1", "user", "now")]);
    });

    await act(async () => {
      await result.current.p.flush();
    });

    const stored = localStorage.getItem("ucp:t6");
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored!).messages).toHaveLength(1);
  });

  it("onLoadError fires on corrupted JSON", async () => {
    localStorage.setItem("ucp:t7", "{not valid json");
    const onLoadError = vi.fn();

    renderHook(() => {
      const mock = useMockChat();
      usePersistentChat(mock.helpers, { id: "t7", onLoadError, debounceMs: 10 });
      return { mock };
    });

    await waitFor(() => expect(onLoadError).toHaveBeenCalled());
  });

  it("honors maxMessages by trimming oldest", async () => {
    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t8", maxMessages: 3, debounceMs: 10 });
      return { mock, p };
    });

    act(() => {
      result.current.mock.helpers.setMessages([
        makeMessage("1", "user", "a"),
        makeMessage("2", "user", "b"),
        makeMessage("3", "user", "c"),
        makeMessage("4", "user", "d"),
        makeMessage("5", "user", "e"),
      ]);
    });

    await waitFor(() => {
      const stored = localStorage.getItem("ucp:t8");
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored!);
      expect(parsed.messages).toHaveLength(3);
      expect(parsed.messages[0].id).toBe("3");
    });
  });

  it("preserves leading system message during trim", async () => {
    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t9", maxMessages: 3, debounceMs: 10 });
      return { mock, p };
    });

    act(() => {
      result.current.mock.helpers.setMessages([
        makeMessage("s", "system", "you are helpful"),
        makeMessage("1", "user", "a"),
        makeMessage("2", "user", "b"),
        makeMessage("3", "user", "c"),
        makeMessage("4", "user", "d"),
      ]);
    });

    await waitFor(() => {
      const stored = localStorage.getItem("ucp:t9");
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored!);
      expect(parsed.messages).toHaveLength(3);
      expect(parsed.messages[0].role).toBe("system");
      expect(parsed.messages[parsed.messages.length - 1].id).toBe("4");
    });
  });

  it("syncs across two hooks via broadcast", async () => {
    const { result: r1 } = renderHook(() => {
      const mock = useMockChat();
      usePersistentChat(mock.helpers, { id: "shared", debounceMs: 5 });
      return mock;
    });
    const { result: r2 } = renderHook(() => {
      const mock = useMockChat();
      usePersistentChat(mock.helpers, { id: "shared", debounceMs: 5 });
      return mock;
    });

    act(() => {
      r1.current.helpers.setMessages([makeMessage("x", "user", "broadcast me")]);
    });

    await waitFor(
      () => {
        expect(r2.current.helpers.messages).toHaveLength(1);
      },
      { timeout: 1000 },
    );
  });

  it("calls onLoad after successful hydration", async () => {
    seed("t-onload", [makeMessage("a", "user", "x")]);
    const onLoad = vi.fn();
    renderHook(() => {
      const mock = useMockChat();
      usePersistentChat(mock.helpers, { id: "t-onload", onLoad, debounceMs: 10 });
      return mock;
    });
    await waitFor(() => expect(onLoad).toHaveBeenCalled());
  });

  it("clears storage entry when messages emptied", async () => {
    seed("t-empty", [makeMessage("a", "user", "x")]);
    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t-empty", debounceMs: 5 });
      return { mock, p };
    });
    await waitFor(() => expect(result.current.mock.helpers.messages).toHaveLength(1));
    act(() => {
      result.current.mock.helpers.setMessages([]);
    });
    await waitFor(() => {
      expect(localStorage.getItem("ucp:t-empty")).toBeNull();
    });
  });

  it("uses memoryAdapter via storage: 'memory'", async () => {
    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, { id: "t-mem", storage: "memory", debounceMs: 5 });
      return { mock, p };
    });
    act(() => {
      result.current.mock.helpers.setMessages([makeMessage("1", "user", "in-mem")]);
    });
    await waitFor(() => {
      expect(localStorage.getItem("ucp:t-mem")).toBeNull();
    });
  });

  it("recovers from quota error by trimming and retrying", async () => {
    let calls = 0;
    const writeSpy = vi.fn();
    const adapter = {
      get: () => null,
      remove: () => {
        /* noop */
      },
      set: (_key: string, value: string) => {
        calls++;
        if (calls === 1) {
          const err = new DOMException("quota", "QuotaExceededError");
          throw err;
        }
        writeSpy(value);
      },
    };

    const { result } = renderHook(() => {
      const mock = useMockChat();
      const p = usePersistentChat(mock.helpers, {
        id: "tq",
        storage: adapter,
        debounceMs: 5,
        onWriteError: vi.fn(),
      });
      return { mock, p };
    });

    act(() => {
      result.current.mock.helpers.setMessages([
        makeMessage("1", "user", "a"),
        makeMessage("2", "user", "b"),
        makeMessage("3", "user", "c"),
        makeMessage("4", "user", "d"),
      ]);
    });

    await waitFor(() => expect(writeSpy).toHaveBeenCalled());
    const written = JSON.parse(writeSpy.mock.calls[0][0]);
    expect(written.messages.length).toBeLessThan(4);
  });

  it("isolates different ids", async () => {
    seed("alpha", [makeMessage("a", "user", "alpha-msg")]);
    seed("beta", [makeMessage("b", "user", "beta-msg")]);

    const { result: rA } = renderHook(() => {
      const mock = useMockChat();
      usePersistentChat(mock.helpers, { id: "alpha", debounceMs: 10 });
      return mock;
    });
    const { result: rB } = renderHook(() => {
      const mock = useMockChat();
      usePersistentChat(mock.helpers, { id: "beta", debounceMs: 10 });
      return mock;
    });

    await waitFor(() => {
      expect((rA.current.helpers.messages[0] as UIMessage & { id: string }).id).toBe("a");
      expect((rB.current.helpers.messages[0] as UIMessage & { id: string }).id).toBe("b");
    });
  });
});
