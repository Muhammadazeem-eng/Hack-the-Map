import { describe, expect, it } from "vitest";
import es from "@/i18n/es.json";
import { statusLabel } from "./status-label";

const label = (status: Parameters<typeof statusLabel>[0]) => statusLabel(status, es.guide, es.weekdays);

describe("statusLabel", () => {
  it("says until when a place is open", () => {
    expect(label({ state: "open", closes: "19:00" })).toBe("Abierto · hasta las 19:00");
  });
  it("says when it opens later today", () => {
    expect(label({ state: "later", opens: "09:30" })).toBe("Abre hoy a las 9:30");
  });
  it("says tomorrow, or names the day", () => {
    expect(label({ state: "closed", opens: "08:00", weekday: 2, tomorrow: true })).toBe("Cerrado · mañana 8:00");
    expect(label({ state: "closed", opens: "08:00", weekday: 1, tomorrow: false })).toBe("Cerrado · lunes 8:00");
  });
  it("never claims open or closed without hours", () => {
    expect(label({ state: "unknown" })).toBe("Confirma el horario");
  });
});
