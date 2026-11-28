import { describe, expect, it } from "vitest";
import { initialLocationState, nextLocationState, type MyLocationState } from "./my-location";

const fix = { type: "success", lat: 41.38, lng: 2.17, accuracy: 30 } as const;
const devicePosition = { lat: 41.38, lng: 2.17, accuracy: 30, source: "device" } as const;

describe("nextLocationState", () => {
  it("goes from idle to locating to a device position", () => {
    const locating = nextLocationState(initialLocationState, { type: "request" });
    expect(locating).toEqual({ device: "locating", position: null, radiusKm: 2 });
    expect(nextLocationState(locating, fix)).toEqual({ device: "idle", position: devicePosition, radiusKm: 2 });
  });

  it("marks the device unavailable on any failure, so its button disappears without an error", () => {
    const locating = nextLocationState(initialLocationState, { type: "request" });
    expect(nextLocationState(locating, { type: "failure" })).toEqual({ device: "unavailable", position: null, radiusKm: 2 });
  });

  it("never asks the device again once it is unavailable", () => {
    const unavailable: MyLocationState = { device: "unavailable", position: null, radiusKm: 2 };
    expect(nextLocationState(unavailable, { type: "request" })).toBe(unavailable);
    expect(nextLocationState(unavailable, fix)).toBe(unavailable);
  });

  it("keeps a known position when a later request fails", () => {
    const refreshing: MyLocationState = { device: "locating", position: devicePosition, radiusKm: 2 };
    expect(nextLocationState(refreshing, { type: "failure" })).toEqual({ device: "unavailable", position: devicePosition, radiusKm: 2 });
  });

  it("lets the visitor set a point by hand, even when the device is unavailable", () => {
    const unavailable: MyLocationState = { device: "unavailable", position: null, radiusKm: 2 };
    expect(nextLocationState(unavailable, { type: "set", lat: 41.4, lng: 2.15 })).toEqual({
      device: "unavailable",
      position: { lat: 41.4, lng: 2.15, accuracy: null, source: "manual" },
      radiusKm: 2,
    });
  });

  it("takes the centre of the selected districts as the position", () => {
    expect(nextLocationState(initialLocationState, { type: "district", lat: 41.385, lng: 2.17 })).toEqual({
      device: "idle",
      position: { lat: 41.385, lng: 2.17, accuracy: null, source: "district" },
      radiusKm: 2,
    });
  });

  it("starts at 2 km, lets the visitor choose another radius or any distance, and keeps it when the position changes", () => {
    expect(initialLocationState.radiusKm).toBe(2);
    const anyDistance = nextLocationState(initialLocationState, { type: "radius", km: null });
    expect(anyDistance.radiusKm).toBeNull();
    const moved = nextLocationState(anyDistance, { type: "set", lat: 41.4, lng: 2.15 });
    expect(moved.radiusKm).toBeNull();
  });

  it("lets a later district choice replace a point set by hand, and the other way round", () => {
    const manual = nextLocationState(initialLocationState, { type: "set", lat: 41.4, lng: 2.15 });
    const district = nextLocationState(manual, { type: "district", lat: 41.385, lng: 2.17 });
    expect(district.position?.source).toBe("district");
    expect(nextLocationState(district, { type: "set", lat: 41.4, lng: 2.15 }).position?.source).toBe("manual");
  });

  it("clears the position when the districts are cleared, but only if it came from them", () => {
    const district = nextLocationState(initialLocationState, { type: "district", lat: 41.385, lng: 2.17 });
    expect(nextLocationState(district, { type: "districtCleared" }).position).toBeNull();
    const manual = nextLocationState(initialLocationState, { type: "set", lat: 41.4, lng: 2.15 });
    expect(nextLocationState(manual, { type: "districtCleared" })).toBe(manual);
  });

  it("replaces a device position with a point set by hand, and the other way round", () => {
    const manual = nextLocationState({ device: "idle", position: devicePosition, radiusKm: 2 }, { type: "set", lat: 41.4, lng: 2.15 });
    expect(manual.position?.source).toBe("manual");
    const locating = nextLocationState(manual, { type: "request" });
    expect(nextLocationState(locating, fix).position).toEqual(devicePosition);
  });
});
