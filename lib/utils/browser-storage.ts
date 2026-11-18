import type { StateStorage } from "zustand/middleware";

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

/**
 * localStorage in the browser, a no-op during server rendering.
 * Never touches the global `localStorage` on the server: newer Node versions
 * expose it experimentally and log "localStorage is not available because
 * --localstorage-file was not provided" when it is accessed.
 */
export function browserStorage(): StateStorage {
  return typeof window === "undefined" ? noopStorage : window.localStorage;
}
