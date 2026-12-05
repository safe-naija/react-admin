"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { alertsApi, incidentsApi } from "@/lib/api";
import {
  PageHeader, EmptyState, PageLoader,
  Badge, Spinner, ConfirmModal,
} from "@/components/ui";
import { SEVERITY, INCIDENT_TYPES, dateTime, timeAgo } from "@/lib/utils";
import type { AlertSeverity, Incident, IncidentType } from "@/types";
import { useCan } from "@/lib/permissions";

// Default severity when an alert starts from a verified report (editable)
const SEVERITY_FOR_TYPE: Record<IncidentType, AlertSeverity> = {
  robbery: "high", assault: "high", fire: "high", civil_unrest: "high",
  accident: "medium", road_block: "medium", flooding: "medium",
  suspicious_activity: "low",
  power_outage: "informational", other: "medium",
};

function draftFromIncident(inc: Incident) {
  const label = INCIDENT_TYPES[inc.incident_type]?.label ?? "Incident";
  const where = inc.address ? ` near ${inc.address}` : "";
  return {
    title:   `${label} reported${where}`.slice(0, 100),
    message: (inc.description?.trim() ||
      `A verified ${label.toLowerCase()} report${where}. Stay alert and avoid the area if you can.`).slice(0, 500),
    severity: SEVERITY_FOR_TYPE[inc.incident_type] ?? "medium",
  };
}

// Phase 1 pilot city: Ilorin, Kwara State. Coordinates are approximate
// area centres; add neighbourhood presets once verified on a map.
const PILOT_AREAS = [
  { label: "Central Ilorin",          lat: 8.4966, lng: 4.5421 },
  { label: "University of Ilorin",    lat: 8.4799, lng: 4.6744 },
  { label: "Custom coordinates",      lat: 8.4966, lng: 4.5421 },
];

const SEVERITY_OPTIONS: AlertSeverity[] = ["high", "medium", "low", "informational"];

const EXPIRY_OPTIONS = [
  { label: "1 hour",   value: 1  },
  { label: "3 hours",  value: 3  },
  { label: "6 hours",  value: 6  },
  { label: "12 hours", value: 12 },
  { label: "24 hours", value: 24 },
  { label: "No expiry",value: 0  },
];

function AlertComposer({
  onCreated, source, onUnlink,
}: {
  onCreated: () => void;
  /** Verified report this alert is created from (prefills the form and links it) */
  source?: Incident | null;
  onUnlink?: () => void;
}) {
  const draft = source ? draftFromIncident(source) : null;
  const [title,       setTitle]       = useState(draft?.title ?? "");
  const [message,     setMessage]     = useState(draft?.message ?? "");
  const [severity,    setSeverity]    = useState<AlertSeverity>(draft?.severity ?? "high");
  const [areaIdx,     setAreaIdx]     = useState(source ? PILOT_AREAS.length - 1 : 0);
  const [customLat,   setCustomLat]   = useState(source ? String(source.latitude)  : "8.4966");
  const [customLng,   setCustomLng]   = useState(source ? String(source.longitude) : "4.5421");
  const [radiusKm,    setRadiusKm]    = useState(2);
  const [expiryHours, setExpiryHours] = useState(6);
  const [busy,        setBusy]        = useState(false);
  const [error,       setError]       = useState<string | null>(null);
  const [success,     setSuccess]     = useState(false);

  const selectedArea = PILOT_AREAS[areaIdx];
  const isCustom     = selectedArea.label === "Custom coordinates";
  const lat          = isCustom ? parseFloat(customLat) : selectedArea.lat;
  const lng          = isCustom ? parseFloat(customLng) : selectedArea.lng;

  const sevCfg = SEVERITY[severity];

  // Real reach: users with a saved place overlapping this circle, or a fresh
  // position inside it (same rule as the push broadcast).
  const reachKey = Number.isFinite(lat) && Number.isFinite(lng)
    ? ["alert-reach", lat, lng, radiusKm] as const
    : null;
  const { data: reach } = useSWR(reachKey, ([, la, ln, r]) => alertsApi.reach(la, ln, r), {
    keepPreviousData: true,
  });
  const reachUsers = reach?.ok ? reach.data.users : null;
  const reachText  = reachUsers === null ? "…" : String(reachUsers);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setBusy(true);
    setError(null);

    const result = await alertsApi.create({
      ...(source ? { incident_id: source.id } : {}),
      title:            title.trim(),
      message:          message.trim(),
      severity,
      latitude:         lat,
      longitude:        lng,
      radius_km:        radiusKm,
      expires_in_hours: expiryHours > 0 ? expiryHours : undefined,
    });

    setBusy(false);

    if (result.ok) {
      setSuccess(true);
      setTitle(""); setMessage("");
      setTimeout(() => { setSuccess(false); onCreated(); onUnlink?.(); }, 2000);
    } else {
      setError(result.error.message);
    }
  }

  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-5">
        <span className="text-xl">📢</span>
        <h2 className="font-semibold text-navy">Broadcast new alert</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {source && (
          <div className="rounded-lg border border-info-border bg-info-bg p-3 text-xs flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-navy">
                Linked to report: {INCIDENT_TYPES[source.incident_type]?.emoji} {INCIDENT_TYPES[source.incident_type]?.label}
              </p>
              <p className="text-muted mt-0.5">
                {source.address ?? "No address"} · prefilled from the report, edit before sending
              </p>
            </div>
            {onUnlink && (
              <button type="button" onClick={onUnlink} className="text-info hover:underline shrink-0">
                Unlink
              </button>
            )}
          </div>
        )}
        {/* Severity */}
        <div>
          <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-2">
            Severity
          </label>
          <div className="flex gap-2 flex-wrap">
            {SEVERITY_OPTIONS.map((s) => {
              const cfg     = SEVERITY[s];
              const active  = severity === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeverity(s)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                    active
                      ? `border-current ${cfg.badge}`
                      : "border-border text-muted hover:border-gray-300"
                  }`}
                >
                  {cfg.emoji} {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
            Title <span className="text-danger">*</span>
          </label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Armed robbery reported — Bodija Junction"
            maxLength={100}
            required
          />
          <p className="text-xs text-muted text-right mt-1">{title.length}/100</p>
        </div>

        {/* Message */}
        <div>
          <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
            Message <span className="text-danger">*</span>
          </label>
          <textarea
            className="input resize-none h-24"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe the situation clearly. Include safety advice if relevant."
            maxLength={500}
            required
          />
          <p className="text-xs text-muted text-right mt-1">{message.length}/500</p>
        </div>

        {/* Area + radius row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
              Target area
            </label>
            <select
              className="input"
              value={areaIdx}
              onChange={(e) => setAreaIdx(Number(e.target.value))}
            >
              {PILOT_AREAS.map((a, i) => (
                <option key={a.label} value={i}>{a.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
              Broadcast radius
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0.5}
                max={15}
                step={0.5}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-sm font-semibold text-navy w-14 text-right">
                {radiusKm} km
              </span>
            </div>
            <p className="text-xs text-muted mt-1">
              {reachText} user{reachUsers === 1 ? "" : "s"} will get this push
            </p>
          </div>
        </div>

        {/* Custom coordinates */}
        {isCustom && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
                Latitude
              </label>
              <input className="input" value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                placeholder="8.4966" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
                Longitude
              </label>
              <input className="input" value={customLng}
                onChange={(e) => setCustomLng(e.target.value)}
                placeholder="4.5421" />
            </div>
          </div>
        )}

        {/* Expiry */}
        <div>
          <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
            Auto-expire
          </label>
          <div className="flex gap-2 flex-wrap">
            {EXPIRY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setExpiryHours(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  expiryHours === opt.value
                    ? "bg-navy text-white border-navy"
                    : "border-border text-muted hover:border-gray-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Preview */}
        <div className={`rounded-lg border p-4 ${sevCfg.badge} bg-opacity-10`}>
          <p className="text-xs font-semibold uppercase tracking-wide mb-2 opacity-60">Preview</p>
          <p className="text-sm font-bold">
            {sevCfg.emoji} {title || "Alert title…"}
          </p>
          <p className="text-xs mt-1 opacity-80 leading-relaxed">
            {message || "Alert message…"}
          </p>
          <p className="text-xs mt-2 opacity-50">
            📍 {selectedArea.label} · {radiusKm}km radius
            {expiryHours > 0 ? ` · expires in ${expiryHours}h` : " · no expiry"}
          </p>
        </div>

        {error && (
          <div className="bg-danger-bg border border-danger-border rounded-lg p-3">
            <p className="text-danger text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-success-bg border border-success-border rounded-lg p-3">
            <p className="text-success text-sm font-medium">
              ✅ Alert broadcast! Push notifications are being dispatched.
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !title.trim() || !message.trim()}
          className="btn-danger w-full h-11 flex items-center justify-center gap-2"
        >
          {busy
            ? <><Spinner className="border-white/30 border-t-white" /> Dispatching…</>
            : `📢 Broadcast to ${reachText} user${reachUsers === 1 ? "" : "s"}`
          }
        </button>
      </form>
    </div>
  );
}

export default function AlertsPage() {
  // useSearchParams needs a Suspense boundary in the App Router
  return (
    <Suspense fallback={<PageLoader />}>
      <AlertsPageInner />
    </Suspense>
  );
}

function AlertsPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const incidentId   = searchParams.get("incident");

  // "Create alert from this report" (moderation page) lands here with ?incident=<id>
  const { data: sourceRes, isLoading: sourceLoading } = useSWR(
    incidentId ? `incident-${incidentId}` : null,
    () => incidentsApi.getById(incidentId!)
  );
  const source = sourceRes?.ok && sourceRes.data.incident.status === "verified"
    ? sourceRes.data.incident
    : null;
  const sourceProblem = incidentId && sourceRes && !source
    ? (sourceRes.ok ? "That report isn't verified, so it can't be linked." : "Linked report not found.")
    : null;

  const { data, isLoading, mutate } = useSWR(
    "admin-alerts",
    () => alertsApi.list(),
    { refreshInterval: 30_000 }
  );

  const maySend = useCan("sendAlerts");
  const [deactivating, setDeactivating] = useState<string | null>(null);
  const [confirmId,    setConfirmId]    = useState<string | null>(null);

  const alerts = data?.ok ? data.data.alerts : [];
  const active = alerts.filter((a) => a.is_active);

  async function handleDeactivate(id: string) {
    setDeactivating(id);
    await alertsApi.deactivate(id);
    setDeactivating(null);
    setConfirmId(null);
    mutate();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts"
        sub="Broadcast geo-targeted safety alerts to nearby users"
      />

      <div className="grid lg:grid-cols-5 gap-6">

        {/* Active alerts list */}
        <div className="lg:col-span-3 space-y-4">
          <div className="card">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
              <h2 className="font-semibold text-navy text-sm">Active alerts</h2>
              <span className="text-xs text-muted">{active.length} live</span>
            </div>

            {isLoading ? (
              <PageLoader />
            ) : active.length === 0 ? (
              <EmptyState emoji="📭" title="No active alerts" sub="Broadcast one using the composer." />
            ) : (
              <div className="divide-y divide-border">
                {active.map((alert) => {
                  const sev = SEVERITY[alert.severity];
                  return (
                    <div key={alert.id} className="p-4 flex items-start gap-3">
                      <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                        alert.severity === "high"   ? "bg-danger" :
                        alert.severity === "medium" ? "bg-warning" :
                        alert.severity === "low"    ? "bg-success" : "bg-info"
                      }`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-navy">{alert.title}</p>
                          <Badge className={sev.badge}>{sev.label}</Badge>
                        </div>
                        <p className="text-xs text-muted mt-1 line-clamp-2">{alert.message}</p>
                        <div className="flex gap-3 mt-2 text-xs text-muted flex-wrap">
                          <span>📍 {alert.latitude.toFixed(3)}, {alert.longitude.toFixed(3)}</span>
                          <span>📡 {alert.radius_km}km radius</span>
                          <span>📱 {alert.push_sent_count} notified</span>
                          {alert.incident_id && (
                            <Link href={`/dashboard/moderation/${alert.incident_id}`} className="text-info hover:underline">
                              📝 From report: {alert.incident
                                ? `${INCIDENT_TYPES[alert.incident.incident_type]?.label ?? "report"}${alert.incident.address ? ` · ${alert.incident.address}` : ""}`
                                : "view"}
                            </Link>
                          )}
                          <span>🕐 {timeAgo(alert.created_at)}</span>
                          {alert.expires_at && (
                            <span>⏱ expires {timeAgo(alert.expires_at)}</span>
                          )}
                        </div>
                      </div>
                      {maySend && (
                        <button
                          onClick={() => setConfirmId(alert.id)}
                          disabled={deactivating === alert.id}
                          className="text-xs text-danger hover:underline shrink-0 disabled:opacity-50"
                        >
                          {deactivating === alert.id ? <Spinner /> : "Deactivate"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past alerts */}
          {alerts.filter((a) => !a.is_active).length > 0 && (
            <div className="card">
              <div className="px-5 py-3.5 border-b border-border">
                <h2 className="font-semibold text-navy text-sm">Past alerts</h2>
              </div>
              <div className="divide-y divide-border">
                {alerts.filter((a) => !a.is_active).map((alert) => {
                  const sev = SEVERITY[alert.severity];
                  return (
                    <div key={alert.id} className="p-4 flex items-start gap-3 opacity-60">
                      <div className="w-2 h-2 rounded-full mt-2 bg-gray-300 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-navy">{alert.title}</p>
                          <Badge className={sev.badge}>{sev.label}</Badge>
                          <span className="text-xs text-muted bg-gray-100 px-2 py-0.5 rounded-full">Inactive</span>
                        </div>
                        <div className="flex gap-3 mt-1 text-xs text-muted">
                          <span>📱 {alert.push_sent_count} notified</span>
                          <span>{dateTime(alert.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="lg:col-span-2">
          {sourceProblem && (
            <p className="text-xs text-danger mb-3">{sourceProblem}</p>
          )}
          {!maySend ? (
            <div className="card p-5"><p className="text-xs text-muted">View only: your role can't make changes.</p></div>
          ) : incidentId && sourceLoading ? (
            <PageLoader />
          ) : (
            <AlertComposer
              key={source?.id ?? "blank"}
              source={source}
              onUnlink={incidentId ? () => router.replace("/dashboard/alerts") : undefined}
              onCreated={() => mutate()}
            />
          )}
        </div>
      </div>

      {confirmId && (
        <ConfirmModal
          title="Deactivate this alert?"
          message="This will stop the alert from appearing in users' feeds. This action cannot be undone."
          confirm="Deactivate"
          variant="danger"
          onConfirm={() => handleDeactivate(confirmId)}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </div>
  );
}
