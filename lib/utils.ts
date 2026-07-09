import { formatDistanceToNow, format } from "date-fns";
import type { AlertSeverity, IncidentStatus, IncidentType } from "@/types";

// ── Date helpers ──────────────────────────────────────────────────────────────
export function timeAgo(iso: string): string {
  try { return formatDistanceToNow(new Date(iso), { addSuffix: true }); }
  catch { return "—"; }
}
export function dateTime(iso: string): string {
  try { return format(new Date(iso), "d MMM yyyy, HH:mm"); }
  catch { return "—"; }
}

// ── Severity config ───────────────────────────────────────────────────────────
export const SEVERITY: Record<AlertSeverity, { label: string; emoji: string; badge: string }> = {
  high:          { label: "High",   emoji: "🔴", badge: "badge-high" },
  medium:        { label: "Medium", emoji: "🟠", badge: "badge-medium" },
  low:           { label: "Low",    emoji: "🟢", badge: "badge-low" },
  informational: { label: "Info",   emoji: "🔵", badge: "badge-informational" },
};

// ── Status config ─────────────────────────────────────────────────────────────
export const STATUS: Record<IncidentStatus, { label: string; badge: string }> = {
  pending:      { label: "Pending",      badge: "badge-pending" },
  under_review: { label: "Under review", badge: "badge-pending" },
  verified:     { label: "Verified",     badge: "badge-verified" },
  rejected:     { label: "Rejected",     badge: "badge-rejected" },
  resolved:     { label: "Resolved",     badge: "badge-verified" },
  flagged:      { label: "Flagged ⚠️",   badge: "badge-flagged" },
};

// ── Incident type config ──────────────────────────────────────────────────────
export const INCIDENT_TYPES: Record<IncidentType, { label: string; emoji: string }> = {
  robbery:              { label: "Robbery",             emoji: "🔫" },
  assault:              { label: "Assault",             emoji: "⚠️"  },
  accident:             { label: "Accident",            emoji: "🚗" },
  fire:                 { label: "Fire",                emoji: "🔥" },
  civil_unrest:         { label: "Civil unrest",        emoji: "👥" },
  road_block:           { label: "Road block",          emoji: "🚧" },
  suspicious_activity:  { label: "Suspicious activity", emoji: "👁️" },
  flooding:             { label: "Flooding",            emoji: "🌊" },
  power_outage:         { label: "Power outage",        emoji: "⚡" },
  other:                { label: "Other",               emoji: "📌" },
};

// ── Reputation colour ─────────────────────────────────────────────────────────
export function repColor(score: number): string {
  if (score >= 70) return "text-success";
  if (score >= 40) return "text-warning";
  return "text-danger";
}

// ── Trust score label ─────────────────────────────────────────────────────────
export function trustLabel(score: number): string {
  if (score >= 70) return "High";
  if (score >= 40) return "Medium";
  return "Low";
}

// ── Google Maps link ──────────────────────────────────────────────────────────
export function mapsUrl(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${lat},${lng}`;
}
