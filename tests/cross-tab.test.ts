import { describe, it, expect, vi } from "vitest";
import { createBroadcast } from "../src/utils/broadcast.js";

describe("broadcast bus", () => {
  it("delivers messages across two buses on same channel", async () => {
    const channel = "ucp:tab-test";
    const key = "ucp:tab-test";
    const a = createBroadcast(channel, key);
    const b = createBroadcast(channel, key);

    const received = vi.fn();
    b.subscribe(received);

    a.post("hello");

    await new Promise((r) => setTimeout(r, 30));
    expect(received).toHaveBeenCalledWith("hello");

    a.close();
    b.close();
  });

  it("does not echo own messages back", async () => {
    const a = createBroadcast("ucp:tab-echo", "ucp:tab-echo");
    const received = vi.fn();
    a.subscribe(received);
    a.post("self");
    await new Promise((r) => setTimeout(r, 30));
    expect(received).not.toHaveBeenCalled();
    a.close();
  });

  it("supports unsubscribe", async () => {
    const a = createBroadcast("ucp:tab-unsub", "ucp:tab-unsub");
    const b = createBroadcast("ucp:tab-unsub", "ucp:tab-unsub");
    const received = vi.fn();
    const unsub = b.subscribe(received);
    unsub();
    a.post("payload");
    await new Promise((r) => setTimeout(r, 30));
    expect(received).not.toHaveBeenCalled();
    a.close();
    b.close();
  });
});
