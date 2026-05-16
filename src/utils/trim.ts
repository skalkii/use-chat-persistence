import type { UIMessage } from "@ai-sdk/react";

export function trimMessages<M extends UIMessage>(messages: M[], max: number): M[] {
  if (max <= 0 || messages.length <= max) return messages;
  const first = messages[0];
  const preserveSystem = first?.role === "system";
  if (preserveSystem) {
    if (messages.length - 1 <= max - 1) return messages;
    const keep = messages.slice(messages.length - (max - 1));
    return [first, ...keep];
  }
  return messages.slice(messages.length - max);
}
