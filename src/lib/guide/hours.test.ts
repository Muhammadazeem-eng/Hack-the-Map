import { describe, expect, it } from "vitest";
import { closesNextDay, formatTime, googleMapsUrl, groupHours, hoursByDay } from "./hours";

const weekdays = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, opens: "09:00", closes: "12:00" }));

describe("hours", () => {
  it("writes times without a leading zero", () => {
    expect(formatTime("09:00")).toBe("9:00");
    expect(formatTime("15:30")).toBe("15:30");
  });

  it("recognises hours that end the next day", () => {
    expect(closesNextDay({ weekday: 1, opens: "21:00", closes: "08:00" })).toBe(true);
    expect(closesNextDay({ weekday: 1, opens: "09:00", closes: "12:00" })).toBe(false);
  });

  it("lists all seven days, with closed days empty", () => {
    const days = hoursByDay(weekdays);
    expect(days).toHaveLength(7);
    expect(days[5].periods).toEqual([]);
    expect(days[0].periods).toHaveLength(1);
  });

  it("groups consecutive days with the same hours", () => {
    const groups = groupHours([...weekdays, { weekday: 2, opens: "16:00", closes: "19:00" }]);
    expect(groups.map((g) => `${g.from}-${g.to}:${g.periods.length}`)).toEqual(["1-1:1", "2-2:2", "3-5:1", "6-7:0"]);
  });

  it("builds a Google Maps link from coordinates, or from the address", () => {
    expect(googleMapsUrl({ name: "X", address: "c/ Riereta, 24", lat: 41.3778, lng: 2.1688 })).toBe(
      "https://www.google.com/maps/search/?api=1&query=41.3778%2C2.1688",
    );
    expect(googleMapsUrl({ name: "X", address: "c/ Riereta, 24", lat: null, lng: null })).toContain("Riereta");
  });
});
