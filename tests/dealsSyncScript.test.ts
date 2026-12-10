import { describe, it, expect, vi, afterEach } from "vitest";
import { DEALS_SYNC_CODE } from "@/components/DealsSyncScript";

type El = { hidden: boolean; attrs: Record<string, string>; getAttribute: (k: string) => string | null; hasAttribute: (k: string) => boolean };
const el = (attrs: Record<string, string>, hidden = false): El => ({ hidden, attrs, getAttribute: (k) => attrs[k] ?? null, hasAttribute: (k) => k in attrs });

function run(box: El & { items: El[] }) {
  const script = { previousElementSibling: Object.assign(box, { querySelectorAll: () => box.items }) };
  new Function("document", DEALS_SYNC_CODE)({ currentScript: script });
}

afterEach(() => vi.useRealTimers());

describe("inline deals sync", () => {
  it("shows today's deal and the box before the page script loads", () => {
    vi.useFakeTimers({ now: new Date("2026-12-10T17:00:00Z") });
    const today = el({ "data-starts": "2026-12-10", "data-ends": "2026-12-10" }, true);
    const later = el({ "data-starts": "2026-12-12", "data-ends": "2026-12-12" });
    const box = Object.assign(el({ "data-deals": "" }, true), { items: [today, later] });
    run(box);
    expect([box.hidden, today.hidden, later.hidden]).toEqual([false, false, true]);
  });

  it("hides the whole box when no deal runs today (US Eastern)", () => {
    vi.useFakeTimers({ now: new Date("2026-12-11T03:00:00Z") }); // still Dec 10 in New York
    const ended = el({ "data-starts": "2026-12-09", "data-ends": "2026-12-09" });
    const box = Object.assign(el({ "data-deals": "" }), { items: [ended] });
    run(box);
    expect([box.hidden, ended.hidden]).toEqual([true, true]);
  });

  it("leaves unrelated elements alone", () => {
    const other = Object.assign(el({}), { items: [] as El[] });
    run(other);
    expect(other.hidden).toBe(false);
  });
});
