import { jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export type UserRole = "admin" | "staff" | "customer";
export type AccountStatus = "active" | "deactivated" | "blocked";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  plugins: [jwtClient()],
});

declare module "better-auth/react" {
  interface User {
    role: UserRole;
    status: AccountStatus;
    phone?: string;
  }
}

export const { signIn, signUp, signOut, useSession } = authClient;