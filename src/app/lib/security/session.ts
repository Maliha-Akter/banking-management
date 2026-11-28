import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth, type User } from "../auth";

export type UserRole = "admin" | "staff" | "customer";

function normalizeRole(rawRole?: string | null): UserRole {
  const role = rawRole?.toLowerCase().trim();
  if (role === "admin") return "admin";
  if (role === "staff") return "staff";
  return "customer";
}

export const getUserSession = async (): Promise<User | null> => {
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) return null;

  const user = session.user as User & { role?: string };
  return {
    ...user,
    role: normalizeRole(user.role),
  } as User;
};

export const requireRole = async (allowed: UserRole | UserRole[]) => {
  const user = await getUserSession();

  if (!user) {
    redirect("/auth/login");
  }

  const typedUser = user as User & { role?: string; status?: string };

  if (typedUser.status === "blocked" || typedUser.status === "deactivated") {
    redirect("/unauthorized");
  }

  const allowedRoles = Array.isArray(allowed) ? allowed : [allowed];
  const currentRole = normalizeRole(typedUser.role);

  if (!allowedRoles.includes(currentRole)) {
    redirect("/unauthorized");
  }

  return typedUser;
};