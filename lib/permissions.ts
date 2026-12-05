import { useAuth } from "@/lib/auth-context";
import type { AdminRole } from "@/types";

/**
 * Who can do what. Mirrors the API's requireRole guards
 * (safenaija-backend src/middleware/auth.ts); the API is the real check,
 * this only hides buttons that would fail.
 */
const RULES = {
  moderate:     ["super_admin", "moderator"], // verify / reject reports
  sendAlerts:   ["super_admin", "moderator"], // create / deactivate alerts
  banUsers:     ["super_admin"],
  viewAudit:    ["super_admin"],
} satisfies Record<string, AdminRole[]>;

export type Permission = keyof typeof RULES;

export function can(role: AdminRole | undefined, permission: Permission): boolean {
  return !!role && (RULES[permission] as AdminRole[]).includes(role);
}

export function useCan(permission: Permission): boolean {
  const { session } = useAuth();
  return can(session?.role, permission);
}
