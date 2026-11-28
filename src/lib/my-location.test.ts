import { describe, expect, it } from "vitest";
import { nextLocationState, type MyLocationState } from "./my-location";

const position = { lat: 41.38, lng: 2.17, accuracy: 30 };

describe("nextLocationState", () => {
  it("goes from idle to locating to found", () => {
    const locating = nextLocationState({ status: "idle" }, { type: "request" });
    expect(locating).toEqual({ status: "locating" });
    expect(nextLocationState(locating, { type: "success", position })).toEqual({ status: "found", position });
  });

  it("becomes unavailable on any failure, so the button disappears without an error", () => {
    expect(nextLocationState({ status: "locating" }, { type: "failure" })).toEqual({ status: "unavailable" });
  });

  it("stays unavailable, whatever happens next", () => {
    const unavailable: MyLocationState = { status: "unavailable" };
    expect(nextLocationState(unavailable, { type: "request" })).toBe(unavailable);
    expect(nextLocationState(unavailable, { type: "success", position })).toBe(unavailable);
  });

  it("keeps a known position while it is refreshed, and when the refresh fails", () => {
    const found: MyLocationState = { status: "found", position };
    expect(nextLocationState(found, { type: "request" })).toBe(found);
    expect(nextLocationState(found, { type: "failure" })).toBe(found);
  });
});
