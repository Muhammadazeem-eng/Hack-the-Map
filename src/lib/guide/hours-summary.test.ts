import { describe, expect, it } from "vitest";
import { compactPeriod, compactTime, hoursSummary } from "./hours";

const days = { "1": "L", "2": "M", "3": "X", "4": "J", "5": "V", "6": "S", "7": "D" };
const week = (from: number, to: number, opens: string, closes: string) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ weekday: from + i, opens, closes }));

describe("compact hours", () => {
  it("drops the minutes when they are zero", () => {
    expect(compactTime("09:00")).toBe("9");
    expect(compactTime("09:30")).toBe("9:30");
    expect(compactPeriod({ opens: "09:00", closes: "13:30" })).toBe("9–13:30");
  });
  it("joins days with the same hours", () => {
    expect(hoursSummary([...week(1, 5, "08:00", "14:00"), ...week(6, 6, "09:00", "13:00")], days)).toBe("L–V 8:00–14:00 · S 9:00–13:00");
  });
  it("lists two periods in a day and skips closed days", () => {
    expect(hoursSummary([{ weekday: 2, opens: "08:00", closes: "14:00" }, { weekday: 2, opens: "16:00", closes: "19:00" }], days)).toBe("M 8:00–14:00, 16:00–19:00");
    expect(hoursSummary([], days)).toBe("");
  });
});
