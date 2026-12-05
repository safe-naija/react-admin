import type { ApiResult, Incident, Alert, LinkedAlert, User, AuditLog, DashboardStats, AdminSession } from "@/types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
const TOKEN_KEY = "safenaija_admin_token";

// ── Token helpers ─────────────────────────────────────────────────────────────
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function saveToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// ── Core fetch ────────────────────────────────────────────────────────────────
async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  try {
    const res  = await fetch(`${BASE}${path}`, { ...options, headers });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error ?? { code: "HTTP_ERROR", message: `HTTP ${res.status}` } };
    }
    return json as ApiResult<T>;
  } catch (err: any) {
    return { ok: false, error: { code: "NETWORK_ERROR", message: err?.message ?? "Network error" } };
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    apiFetch<{ session: AdminSession }>("/api/v1/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => apiFetch<{ admin: AdminSession }>("/api/v1/admin/auth/me"),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  stats: () => apiFetch<{ stats: DashboardStats }>("/api/v1/admin/stats"),
};

// ── Incidents ─────────────────────────────────────────────────────────────────
export const incidentsApi = {
  queue: (params: { status?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams();
    if (params.status) q.set("status", params.status);
    if (params.limit)  q.set("limit",  String(params.limit));
    if (params.offset) q.set("offset", String(params.offset));
    return apiFetch<{ incidents: Incident[]; total: number }>(`/api/v1/admin/incidents?${q}`);
  },
  getById: (id: string) =>
    apiFetch<{ incident: Incident; alerts?: LinkedAlert[] }>(`/api/v1/admin/incidents/${id}`),
  moderate: (id: string, status: "verified" | "rejected", note?: string) =>
    apiFetch<{ incident: Incident; message: string }>(`/api/v1/incidents/${id}/moderate`, {
      method: "PATCH",
      body:   JSON.stringify({ status, note }),
    }),
};

// ── Alerts ────────────────────────────────────────────────────────────────────
export const alertsApi = {
  list: () => apiFetch<{ alerts: Alert[] }>("/api/v1/admin/alerts"),
  create: (body: {
    incident_id?:     string;
    title:            string;
    message:          string;
    severity:         string;
    latitude:         number;
    longitude:        number;
    radius_km:        number;
    expires_in_hours?: number;
  }) => apiFetch<{ alert: Alert; message: string }>("/api/v1/alerts", {
    method: "POST",
    body:   JSON.stringify(body),
  }),
  deactivate: (id: string) =>
    apiFetch<{ message: string }>(`/api/v1/alerts/${id}/deactivate`, { method: "PATCH" }),
  /** Users a new alert at this centre/radius would push to. */
  reach: (lat: number, lng: number, radiusKm: number) =>
    apiFetch<{ users: number }>(`/api/v1/admin/alerts/reach?lat=${lat}&lng=${lng}&radius_km=${radiusKm}`),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const usersApi = {
  list: (params: { search?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.limit)  q.set("limit",  String(params.limit));
    if (params.offset) q.set("offset", String(params.offset));
    return apiFetch<{ users: User[]; total: number }>(`/api/v1/admin/users?${q}`);
  },
  ban: (id: string, reason: string) =>
    apiFetch<{ message: string }>(`/api/v1/admin/users/${id}/ban`, {
      method: "PATCH",
      body:   JSON.stringify({ reason }),
    }),
  unban: (id: string) =>
    apiFetch<{ message: string }>(`/api/v1/admin/users/${id}/unban`, { method: "PATCH" }),
};

// ── Audit logs ────────────────────────────────────────────────────────────────
export const auditApi = {
  list: (limit = 50) =>
    apiFetch<{ logs: AuditLog[] }>(`/api/v1/admin/audit?limit=${limit}`),
};
