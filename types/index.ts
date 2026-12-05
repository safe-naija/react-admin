// ── Enums ─────────────────────────────────────────────────────────────────────
export type IncidentStatus   = "pending" | "under_review" | "verified" | "rejected" | "resolved" | "flagged";
export type IncidentType     = "robbery" | "assault" | "accident" | "fire" | "civil_unrest" | "road_block" | "suspicious_activity" | "flooding" | "power_outage" | "other";
export type AlertSeverity    = "high" | "medium" | "low" | "informational";
export type AdminRole        = "super_admin" | "moderator" | "analyst";

// ── Models ────────────────────────────────────────────────────────────────────
export interface AdminUser {
  id:           string;
  email:        string;
  full_name:    string;
  role:         AdminRole;
  is_active:    boolean;
  last_login_at: string | null;
  created_at:   string;
}

export interface Incident {
  id:                 string;
  reporter_id:        string;
  incident_type:      IncidentType;
  description:        string | null;
  status:             IncidentStatus;
  address:            string | null;
  media_url:          string | null;
  trust_score:        number;
  confirmation_count: number;
  is_flagged:         boolean;
  flag_reason:        string | null;
  moderated_by:       string | null;
  moderated_at:       string | null;
  moderation_note:    string | null;
  /** 3+ community confirmations: shown first in the queue */
  fast_track?:        boolean;
  latitude:           number;
  longitude:          number;
  occurred_at:        string;
  created_at:         string;
  // joined
  reporter?: {
    full_name:       string | null;
    phone_number:    string;
    reputation_score: number;
    report_count:    number;
    confirmed_reports: number;
  };
}

export interface Alert {
  id:              string;
  incident_id:     string | null;
  created_by:      string;
  title:           string;
  message:         string;
  severity:        AlertSeverity;
  latitude:        number;
  longitude:       number;
  radius_km:       number;
  is_active:       boolean;
  expires_at:      string | null;
  push_sent_count: number;
  created_at:      string;
  /** Source report, when the alert was created from one */
  incident?: { incident_type: IncidentType; address: string | null } | null;
}

/** Alert as listed on an incident's page */
export interface LinkedAlert {
  id:              string;
  title:           string;
  severity:        AlertSeverity;
  radius_km:       number;
  is_active:       boolean;
  push_sent_count: number;
  created_at:      string;
}

export interface User {
  id:                  string;
  phone_number:        string;
  full_name:           string | null;
  area:                string | null;
  user_type:           string;
  reputation_score:    number;
  report_count:        number;
  confirmed_reports:   number;
  rejected_reports:    number;
  is_banned:           boolean;
  is_verified_reporter: boolean;
  created_at:          string;
}

export interface AuditLog {
  id:          string;
  admin_id:    string | null;
  action:      string;
  entity_type: string;
  entity_id:   string | null;
  before_state: Record<string, unknown> | null;
  after_state:  Record<string, unknown> | null;
  ip_address:   string | null;
  created_at:   string;
  // joined
  admin?: { full_name: string; email: string };
}

export interface DashboardStats {
  pending_incidents:   number;
  verified_today:      number;
  active_alerts:       number;
  new_users_today:     number;
  avg_response_min:    number;
  total_incidents:     number;
  total_users:         number;
}

// ── API response wrapper ──────────────────────────────────────────────────────
export interface ApiOk<T>  { ok: true;  data: T; }
export interface ApiErr    { ok: false; error: { code: string; message: string }; }
export type ApiResult<T>   = ApiOk<T> | ApiErr;

// ── Auth ──────────────────────────────────────────────────────────────────────
export interface AdminSession {
  token:    string;
  adminId:  string;
  email:    string;
  fullName: string;
  role:     AdminRole;
}
