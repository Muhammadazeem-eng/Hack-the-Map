"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's own position on the guide map: from the device ("show where I
 * am"), or a point they set on the map by hand, because a laptop without GPS
 * can be far off, and a volunteer may print a guide for somewhere else.
 *
 * Privacy: the position lives in this browser tab. It reaches the server only
 * when the visitor ticks "include my position" on the PDF download; see
 * src/lib/validation/print-position.ts and .claude/rules/security.md.
 *
 * When the device cannot or may not give a position, `device` becomes
 * "unavailable" and the "show where I am" button disappears. The guide shows
 * no error, and setting the point by hand still works.
 */
export type MyPosition = {
  lat: number;
  lng: number;
  /** Metres. Null when the point was set by hand. */
  accuracy: number | null;
  source: "device" | "manual";
};

export type MyLocationState = {
  device: "idle" | "locating" | "unavailable";
  position: MyPosition | null;
};

export type MyLocationEvent =
  | { type: "request" }
  | { type: "success"; lat: number; lng: number; accuracy: number }
  | { type: "failure" }
  | { type: "set"; lat: number; lng: number };

export const initialLocationState: MyLocationState = { device: "idle", position: null };

/** Pure state transition, kept separate so it can be tested without a browser. */
export function nextLocationState(state: MyLocationState, event: MyLocationEvent): MyLocationState {
  switch (event.type) {
    case "request":
      return state.device === "idle" ? { ...state, device: "locating" } : state;
    case "success":
      if (state.device !== "locating") return state;
      return {
        device: "idle",
        position: { lat: event.lat, lng: event.lng, accuracy: event.accuracy, source: "device" },
      };
    case "failure":
      // Denied, timed out or not available: all treated the same, and silently.
      // A position the visitor already has is kept.
      return state.device === "unavailable" ? state : { ...state, device: "unavailable" };
    case "set":
      return { ...state, position: { lat: event.lat, lng: event.lng, accuracy: null, source: "manual" } };
  }
}

let state: MyLocationState = initialLocationState;
const listeners = new Set<() => void>();

function dispatch(event: MyLocationEvent) {
  const next = nextLocationState(state, event);
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMyLocation(): MyLocationState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initialLocationState,
  );
}

let checked = false;

/** Hides the device button up front when the browser has no geolocation or the visitor already said no. */
export function checkMyLocationSupport() {
  if (checked) return;
  checked = true;
  if (!("geolocation" in navigator)) {
    dispatch({ type: "failure" });
    return;
  }
  navigator.permissions
    ?.query({ name: "geolocation" })
    .then((status) => {
      if (status.state === "denied") dispatch({ type: "failure" });
    })
    // Some browsers do not support this query. The button then stays, and a refusal hides it later.
    .catch(() => {});
}

/** Asks the device for the position. Only ever called from a button press. */
export function requestMyLocation() {
  if (!("geolocation" in navigator)) {
    dispatch({ type: "failure" });
    return;
  }
  dispatch({ type: "request" });
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => dispatch({ type: "success", lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
    () => dispatch({ type: "failure" }),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
  );
}

/** Sets the position to a point the visitor chose on the map. */
export function setMyPosition(lat: number, lng: number) {
  dispatch({ type: "set", lat, lng });
}
