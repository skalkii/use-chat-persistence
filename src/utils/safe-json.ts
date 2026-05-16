export function safeParse<T>(raw: string | null | undefined): { ok: true; value: T } | { ok: false; error: Error; raw: unknown } {
  if (raw == null) {
    return { ok: false, error: new Error("empty value"), raw };
  }
  try {
    return { ok: true, value: JSON.parse(raw) as T };
  } catch (e) {
    return { ok: false, error: e as Error, raw };
  }
}

export function safeStringify(value: unknown): string {
  return JSON.stringify(value);
}
