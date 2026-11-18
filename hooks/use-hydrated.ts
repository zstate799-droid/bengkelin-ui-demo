"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** true only on the client after hydration (persisted stores are then readable). */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
