import { describe, expect, it } from "vitest";
import { initialLocationState, nextLocationState, type MyLocationState } from "./my-location";

const fix = { type: "success", lat: 41.38, lng: 2.17, accuracy: 30 } as const;
const devicePosition = { lat: 41.38, lng: 2.17, accuracy: 30, source: "device" } as const;

describe("nextLocationState", () => {
  it("goes from idle to locating to a device position", () => {
    const locating = nextLocationState(initialLocationState, { type: "request" });
    expect(locating).toEqual({ device: "locating", position: null });
    expect(nextLocationState(locating, fix)).toEqual({ device: "idle", position: devicePosition });
  });

  it("marks the device unavailable on any failure, so its button disappears without an error", () => {
    const locating = nextLocationState(initialLocationState, { type: "request" });
    expect(nextLocationState(locating, { type: "failure" })).toEqual({ device: "unavailable", position: null });
  });

  it("never asks the device again once it is unavailable", () => {
    const unavailable: MyLocationState = { device: "unavailable", position: null };
    expect(nextLocationState(unavailable, { type: "request" })).toBe(unavailable);
    expect(nextLocationState(unavailable, fix)).toBe(unavailable);
  });

  it("keeps a known position when a later request fails", () => {
    const refreshing: MyLocationState = { device: "locating", position: devicePosition };
    expect(nextLocationState(refreshing, { type: "failure" })).toEqual({ device: "unavailable", position: devicePosition });
  });

  it("lets the visitor set a point by hand, even when the device is unavailable", () => {
    const unavailable: MyLocationState = { device: "unavailable", position: null };
    expect(nextLocationState(unavailable, { type: "set", lat: 41.4, lng: 2.15 })).toEqual({
      device: "unavailable",
      position: { lat: 41.4, lng: 2.15, accuracy: null, source: "manual" },
    });
  });

  it("replaces a device position with a point set by hand, and the other way round", () => {
    const manual = nextLocationState({ device: "idle", position: devicePosition }, { type: "set", lat: 41.4, lng: 2.15 });
    expect(manual.position?.source).toBe("manual");
    const locating = nextLocationState(manual, { type: "request" });
    expect(nextLocationState(locating, fix).position).toEqual(devicePosition);
  });
});
