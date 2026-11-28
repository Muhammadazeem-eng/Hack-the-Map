"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's own position, for the "show where I am" button on the guide map.
 *
 * Privacy: the position lives only in this browser tab. It is never sent to the
 * server, stored, or logged. It is kept in one shared store, not in the map,
 * so other parts of the page (later: the PDF download) can read it.
 *
 * When the browser cannot or may not give a position, the state becomes
 * "unavailable" and the button disappears. The guide shows no error: it
 * simply works without the position.
 */
export type MyPosition = { lat: number; lng: number; accuracy: number };

export type MyLocationState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "found"; position: MyPosition }
  | { status: "unavailable" };

export type MyLocationEvent =
  | { type: "request" }
  | { type: "success"; position: MyPosition }
  | { type: "failure" };

/** Pure state transition, kept separate so it can be tested without a browser. */
export function nextLocationState(state: MyLocationState, event: MyLocationEvent): MyLocationState {
  if (state.status === "unavailable") return state;
  switch (event.type) {
    case "request":
      // Keep showing a known position while it is refreshed.
      return state.status === "found" ? state : { status: "locating" };
    case "success":
      return { status: "found", position: event.position };
    case "failure":
      // A failed refresh keeps the last known position.
      if (state.status === "found") return state;
      // Denied, timed out or not available: all treated the same, and silently.
      return { status: "unavailable" };
  }
}

let state: MyLocationState = { status: "idle" };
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

const SERVER_STATE: MyLocationState = { status: "unavailable" };

export function useMyLocation(): MyLocationState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER_STATE,
  );
}

let checked = false;

/** Hides the button up front when the browser has no geolocation or the visitor already said no. */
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

/** Asks the browser for the position. Only ever called from a button press. */
export function requestMyLocation() {
  if (!("geolocation" in navigator)) {
    dispatch({ type: "failure" });
    return;
  }
  dispatch({ type: "request" });
  navigator.geolocation.getCurrentPosition(
    ({ coords }) =>
      dispatch({ type: "success", position: { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy } }),
    () => dispatch({ type: "failure" }),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
  );
}
