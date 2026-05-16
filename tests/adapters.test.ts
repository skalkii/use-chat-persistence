import { describe, it, expect } from "vitest";
import { localStorageAdapter } from "../src/adapters/local-storage.js";
import { sessionStorageAdapter } from "../src/adapters/session-storage.js";
import { memoryAdapter } from "../src/adapters/memory.js";

describe("localStorage adapter", () => {
  it("round-trips a value", async () => {
    const a = localStorageAdapter();
    await a.set("k1", "v1");
    expect(await a.get("k1")).toBe("v1");
    await a.remove("k1");
    expect(await a.get("k1")).toBeNull();
  });

  it("lists keys by prefix", async () => {
    const a = localStorageAdapter();
    await a.set("ucp:a", "1");
    await a.set("ucp:b", "2");
    await a.set("other:c", "3");
    const keys = await a.keys!("ucp:");
    expect(keys.sort()).toEqual(["ucp:a", "ucp:b"]);
  });

  it("isQuotaError matches DOMException name", async () => {
    const { isQuotaError } = await import("../src/adapters/local-storage.js");
    expect(isQuotaError(new DOMException("q", "QuotaExceededError"))).toBe(true);
    expect(isQuotaError({ code: 22 })).toBe(true);
    expect(isQuotaError(new Error("nope"))).toBe(false);
    expect(isQuotaError(null)).toBe(false);
  });
});

describe("sessionStorage adapter", () => {
  it("round-trips a value", async () => {
    const a = sessionStorageAdapter();
    await a.set("k1", "v1");
    expect(await a.get("k1")).toBe("v1");
    await a.remove("k1");
    expect(await a.get("k1")).toBeNull();
  });

  it("returns only matching prefix in keys()", async () => {
    const a = sessionStorageAdapter();
    await a.set("ucp:a", "1");
    await a.set("zzz:b", "2");
    const keys = await a.keys!("ucp:");
    expect(keys).toEqual(["ucp:a"]);
  });
});

describe("memory adapter", () => {
  it("round-trips a value", async () => {
    const a = memoryAdapter();
    await a.set("k1", "v1");
    expect(await a.get("k1")).toBe("v1");
    await a.remove("k1");
    expect(await a.get("k1")).toBeNull();
  });

  it("isolates instances", async () => {
    const a = memoryAdapter();
    const b = memoryAdapter();
    await a.set("k", "fromA");
    expect(await b.get("k")).toBeNull();
  });

  it("filters keys by prefix", async () => {
    const a = memoryAdapter();
    await a.set("ucp:1", "x");
    await a.set("other", "y");
    expect(await a.keys!("ucp:")).toEqual(["ucp:1"]);
  });
});
