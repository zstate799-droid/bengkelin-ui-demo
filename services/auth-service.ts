import type { User } from "@/types";
import { mockAuth } from "@/mocks/handlers";

export interface AuthService {
  login(email: string, password: string): Promise<User>;
}

// [SIMULATED] Demo login with one fixed account (see README).
// TODO(BACKEND): Replace with real auth endpoint (e.g. POST /auth/login + httpOnly session cookie).
export const authService: AuthService = mockAuth;
