import { describe, expect, it } from "vitest";
import { parsePrintPosition, roundPrintPosition } from "./print-position";

describe("parsePrintPosition", () => {
  it("reads form strings and rounds to three decimals", () => {
    expect(parsePrintPosition({ lat: "41.387654", lng: "2.168321" })).toEqual({ lat: 41.388, lng: 2.168 });
  });

  it("accepts numbers too", () => {
    expect(parsePrintPosition({ lat: 41.38, lng: 2.17 })).toEqual({ lat: 41.38, lng: 2.17 });
  });

  it("returns null when the position is missing or empty", () => {
    expect(parsePrintPosition({})).toBeNull();
    expect(parsePrintPosition({ lat: "41.38" })).toBeNull();
    expect(parsePrintPosition({ lat: "", lng: "" })).toBeNull();
  });

  it("returns null for anything that is not a number", () => {
    expect(parsePrintPosition({ lat: "abc", lng: "2.17" })).toBeNull();
    expect(parsePrintPosition({ lat: "Infinity", lng: "2.17" })).toBeNull();
  });

  it("returns null outside Barcelona", () => {
    expect(parsePrintPosition({ lat: "40.4168", lng: "-3.7038" })).toBeNull(); // Madrid
    expect(parsePrintPosition({ lat: "0", lng: "0" })).toBeNull();
  });
});

describe("roundPrintPosition", () => {
  it("rounds both coordinates to three decimals", () => {
    expect(roundPrintPosition({ lat: 41.38049, lng: 2.17351 })).toEqual({ lat: 41.38, lng: 2.174 });
  });
});
