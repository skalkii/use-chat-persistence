import { describe, it, expect } from "vitest";
import { listChats, deleteChat, clearAllChats } from "../src/utils/management.js";
import { SCHEMA_VERSION } from "../src/version.js";

function seed(id: string) {
  localStorage.setItem(
    `ucp:${id}`,
    JSON.stringify({ v: SCHEMA_VERSION, id, messages: [], updatedAt: Date.now() }),
  );
}

describe("management utilities", () => {
  it("listChats returns ids stripped of prefix", async () => {
    seed("alpha");
    seed("beta");
    const ids = await listChats();
    expect(ids.sort()).toEqual(["alpha", "beta"]);
  });

  it("deleteChat removes a single chat", async () => {
    seed("gamma");
    seed("delta");
    await deleteChat("gamma");
    const ids = await listChats();
    expect(ids).toEqual(["delta"]);
  });

  it("clearAllChats removes all chats matching prefix", async () => {
    seed("one");
    seed("two");
    localStorage.setItem("other:keep", "preserve");
    await clearAllChats();
    const ids = await listChats();
    expect(ids).toEqual([]);
    expect(localStorage.getItem("other:keep")).toBe("preserve");
  });

  it("honors custom keyPrefix", async () => {
    localStorage.setItem(
      "myapp:x",
      JSON.stringify({ v: SCHEMA_VERSION, id: "x", messages: [], updatedAt: 0 }),
    );
    const ids = await listChats({ keyPrefix: "myapp:" });
    expect(ids).toEqual(["x"]);
  });
});
