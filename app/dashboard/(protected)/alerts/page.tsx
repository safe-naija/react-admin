"use client";
import { useState } from "react";
import useSWR from "swr";
import { alertsApi } from "@/lib/api";
import {
  PageHeader, EmptyState, PageLoader,
  Badge, Spinner, ConfirmModal,
} from "@/components/ui";
import { SEVERITY, dateTime, timeAgo } from "@/lib/utils";
import type { AlertSeverity } from "@/types";

const IBADAN_AREAS = [
  { label: "Bodija Junction",        lat: 7.4005, lng: 3.9156 },
  { label: "New Bodija Estate",       lat: 7.4100, lng: 3.9200 },
  { label: "UI Campus",               lat: 7.4056, lng: 3.8964 },
  { label: "Ring Road / Challenge",   lat: 7.3882, lng: 3.8972 },
  { label: "Mokola Roundabout",       lat: 7.4013, lng: 3.8979 },
  { label: "Dugbe Market",            lat: 7.3871, lng: 3.8969 },
  { label: "Iwo Road",                lat: 7.4200, lng: 3.9350 },
  { label: "Agodi Gate",              lat: 7.3970, lng: 3.9000 },
  { label: "Custom coordinates",      lat: 7.3775, lng: 3.9470 },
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

function AlertComposer({ onCreated }: { onCreated: () => void }) {
  const [title,       setTitle]       = useState("");
  const [message,     setMessage]     = useState("");
  const [severity,    setSeverity]    = useState<AlertSeverity>("high");
  const [areaIdx,     setAreaIdx]     = useState(0);
  const [customLat,   setCustomLat]   = useState("7.3775");
  const [customLng,   setCustomLng]   = useState("3.9470");
  const [radiusKm,    setRadiusKm]    = useState(2);
  const [expiryHours, setExpiryHours] = useState(6);
  const [busy,        setBusy]        = useState(false);
  const [error,       setError]       = useState<string | null>(null);
  const [success,     setSuccess]     = useState(false);

  const selectedArea = IBADAN_AREAS[areaIdx];
  const isCustom     = selectedArea.label === "Custom coordinates";
  const lat          = isCustom ? parseFloat(customLat) : selectedArea.lat;
  const lng          = isCustom ? parseFloat(customLng) : selectedArea.lng;

  const sevCfg = SEVERITY[severity];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setBusy(true);
    setError(null);

    const result = await alertsApi.create({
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
      setTimeout(() => { setSuccess(false); onCreated(); }, 2000);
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
              {IBADAN_AREAS.map((a, i) => (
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
              ~{Math.round(Math.PI * radiusKm * radiusKm * 1000)} users estimated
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
                placeholder="7.3775" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
                Longitude
              </label>
              <input className="input" value={customLng}
                onChange={(e) => setCustomLng(e.target.value)}
                placeholder="3.9470" />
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
            : `📢 Broadcast to ~${Math.round(Math.PI * radiusKm * radiusKm * 1000)} users`
          }
        </button>
      </form>
    </div>
  );
}

export default function AlertsPage() {
  const { data, isLoading, mutate } = useSWR(
    "admin-alerts",
    () => alertsApi.list(),
    { refreshInterval: 30_000 }
  );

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
                          <span>🕐 {timeAgo(alert.created_at)}</span>
                          {alert.expires_at && (
                            <span>⏱ expires {timeAgo(alert.expires_at)}</span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => setConfirmId(alert.id)}
                        disabled={deactivating === alert.id}
                        className="text-xs text-danger hover:underline shrink-0 disabled:opacity-50"
                      >
                        {deactivating === alert.id ? <Spinner /> : "Deactivate"}
                      </button>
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
          <AlertComposer onCreated={() => mutate()} />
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
