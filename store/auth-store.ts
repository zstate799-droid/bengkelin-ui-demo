"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { browserStorage } from "@/lib/utils/browser-storage";
import type { User } from "@/types";

// [SIMULATED] Client-side session for the demo login.
// TODO(BACKEND): Replace with a real session (httpOnly cookie) from the auth endpoint.
interface AuthState {
  user: User | null;
  setUser: (u: User | null) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    { name: "bengkelin-demo-auth", storage: createJSONStorage(browserStorage) },
  ),
);
