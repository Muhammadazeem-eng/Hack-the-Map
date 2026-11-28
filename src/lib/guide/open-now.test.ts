import { describe, expect, it } from "vitest";
import { barcelonaNow, bestStatus, openStatus, sortByOpen } from "./open-now";

const weekdays = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, opens: "09:00", closes: "13:00" }));
const at = (weekday: number, time: string) => ({ weekday, minutes: Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) });

describe("openStatus", () => {
  it("is open inside a period and says when it closes", () => {
    expect(openStatus(weekdays, at(3, "10:30"))).toEqual({ state: "open", closes: "13:00" });
  });

  it("is open from the first minute and closed at the closing minute", () => {
    expect(openStatus(weekdays, at(3, "09:00")).state).toBe("open");
    expect(openStatus(weekdays, at(3, "13:00")).state).not.toBe("open");
  });

  it("opens later today", () => {
    expect(openStatus(weekdays, at(3, "07:15"))).toEqual({ state: "later", opens: "09:00" });
  });

  it("picks the next period when there are two in a day", () => {
    const split = [{ weekday: 2, opens: "08:00", closes: "14:00" }, { weekday: 2, opens: "16:00", closes: "19:00" }];
    expect(openStatus(split, at(2, "15:00"))).toEqual({ state: "later", opens: "16:00" });
    expect(openStatus(split, at(2, "17:00"))).toEqual({ state: "open", closes: "19:00" });
  });

  it("is closed until tomorrow after the last period", () => {
    expect(openStatus(weekdays, at(3, "18:00"))).toEqual({ state: "closed", opens: "09:00", weekday: 4, tomorrow: true });
  });

  it("skips closed days: Friday evening points to Monday", () => {
    expect(openStatus(weekdays, at(5, "18:00"))).toEqual({ state: "closed", opens: "09:00", weekday: 1, tomorrow: false });
  });

  it("handles hours that run past midnight", () => {
    const night = [{ weekday: 1, opens: "21:00", closes: "08:00" }];
    expect(openStatus(night, at(1, "23:30"))).toEqual({ state: "open", closes: "08:00" });
    // Tuesday 03:00 is still Monday's night.
    expect(openStatus(night, at(2, "03:00"))).toEqual({ state: "open", closes: "08:00" });
    expect(openStatus(night, at(2, "09:00")).state).toBe("closed");
    expect(openStatus(night, at(1, "12:00"))).toEqual({ state: "later", opens: "21:00" });
  });

  it("wraps the week: Sunday night into Monday morning", () => {
    expect(openStatus([{ weekday: 7, opens: "22:00", closes: "06:00" }], at(1, "05:00")).state).toBe("open");
  });

  it("is unknown without structured hours", () => {
    expect(openStatus([], at(3, "10:00"))).toEqual({ state: "unknown" });
  });
});

describe("bestStatus", () => {
  it("prefers open, then opening later, then closed", () => {
    const closed = { state: "closed" as const, opens: "09:00", weekday: 2, tomorrow: true };
    expect(bestStatus([closed, { state: "later", opens: "15:00" }, { state: "unknown" }])).toEqual({ state: "later", opens: "15:00" });
    expect(bestStatus([closed, { state: "open", closes: "12:00" }, { state: "open", closes: "19:00" }])).toEqual({ state: "open", closes: "19:00" });
    expect(bestStatus([])).toEqual({ state: "unknown" });
  });
});

describe("sortByOpen", () => {
  it("puts open places first and keeps the order otherwise", () => {
    const items = [
      { name: "a", status: { state: "closed" as const, opens: "09:00", weekday: 2, tomorrow: true } },
      { name: "b", status: { state: "open" as const, closes: "19:00" } },
      { name: "c", status: { state: "unknown" as const } },
      { name: "d", status: { state: "later" as const, opens: "15:00" } },
      { name: "e", status: { state: "open" as const, closes: "14:00" } },
    ];
    expect(sortByOpen(items, (item) => item.status).map((item) => item.name)).toEqual(["b", "e", "d", "a", "c"]);
  });
});

describe("barcelonaNow", () => {
  it("uses Barcelona's clock, in winter and in summer time", () => {
    // Saturday 28 November 2026, 12:00 UTC is 13:00 in Barcelona.
    expect(barcelonaNow(new Date("2026-11-28T12:00:00Z"))).toEqual({ weekday: 6, minutes: 13 * 60 });
    // Wednesday 1 July 2026, 22:30 UTC is already Thursday 00:30 in Barcelona.
    expect(barcelonaNow(new Date("2026-07-01T22:30:00Z"))).toEqual({ weekday: 4, minutes: 30 });
  });
});
