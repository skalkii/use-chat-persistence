import { useCallback, useState } from "react";
import type { UIMessage, UseChatHelpers } from "@ai-sdk/react";

export type ChatStatus = "ready" | "submitted" | "streaming" | "error";

export function makeMessage(id: string, role: "user" | "assistant" | "system", text: string): UIMessage {
  return {
    id,
    role,
    parts: [{ type: "text", text }],
  } as unknown as UIMessage;
}

export interface MockChatController {
  helpers: UseChatHelpers<UIMessage>;
  setStatus(status: ChatStatus): void;
}

export function useMockChat(initial: UIMessage[] = [], initialStatus: ChatStatus = "ready"): MockChatController {
  const [messages, setMessagesState] = useState<UIMessage[]>(initial);
  const [status, setStatus] = useState<ChatStatus>(initialStatus);

  const setMessages = useCallback((m: UIMessage[] | ((prev: UIMessage[]) => UIMessage[])) => {
    setMessagesState((prev) => (typeof m === "function" ? (m as (p: UIMessage[]) => UIMessage[])(prev) : m));
  }, []);

  const helpers = {
    messages,
    setMessages,
    status,
    error: undefined,
    id: "test-chat",
    sendMessage: async () => {
      /* noop */
    },
    regenerate: async () => {
      /* noop */
    },
    stop: () => {
      /* noop */
    },
    resumeStream: async () => {
      /* noop */
    },
    clearError: () => {
      /* noop */
    },
    addToolResult: async () => {
      /* noop */
    },
  } as unknown as UseChatHelpers<UIMessage>;

  return { helpers, setStatus };
}
