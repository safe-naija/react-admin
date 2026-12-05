"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import Image from "next/image";
import Link from "next/link";
import { incidentsApi } from "@/lib/api";
import { useCan } from "@/lib/permissions";
import {
  PageLoader, Badge, Spinner, ConfirmModal,
} from "@/components/ui";
import {
  STATUS, SEVERITY, INCIDENT_TYPES, timeAgo, dateTime,
  mapsUrl, repColor, trustLabel,
} from "@/lib/utils";

type Action = "verify" | "verify_alert" | "reject" | null;

export default function IncidentDetailPage() {
  const { id }  = useParams<{ id: string }>();
  const router  = useRouter();

  const { data, isLoading, mutate } = useSWR(
    `incident-${id}`,
    () => incidentsApi.getById(id)
  );

  const [action, setAction]     = useState<Action>(null);
  const [note,   setNote]       = useState("");
  const mayModerate  = useCan("moderate");
  const maySendAlert = useCan("sendAlerts");
  const [busy,   setBusy]       = useState(false);
  const [error,  setError]      = useState<string | null>(null);
  const [confirm, setConfirm]   = useState<Action>(null);

  if (isLoading) return <PageLoader />;
  if (!data?.ok) {
    return (
      <div className="card p-8 text-center">
        <p className="text-danger font-semibold">Incident not found.</p>
        <Link href="/dashboard/moderation" className="text-sm text-info mt-2 inline-block hover:underline">
          ← Back to queue
        </Link>
      </div>
    );
  }

  const inc    = data.data.incident;
  const linkedAlerts = data.data.alerts ?? [];
  const noteOk = note.trim().length >= 3;
  const cfg    = INCIDENT_TYPES[inc.incident_type];
  const status = STATUS[inc.status];
  const rep    = inc.reporter;

  const canModerate = inc.status === "pending" || inc.status === "under_review" || inc.status === "flagged";

  async function handleModerate(decision: "verified" | "rejected", thenAlert = false) {
    setBusy(true);
    setError(null);
    const result = await incidentsApi.moderate(inc.id, decision, note.trim() || undefined);
    setBusy(false);
    setConfirm(null);
    if (result.ok) {
      await mutate();
      // Verify & create alert: open the composer prefilled and linked to this report
      if (thenAlert) router.push(`/dashboard/alerts?incident=${inc.id}`);
      else setTimeout(() => router.push("/dashboard/moderation"), 800);
    } else {
      setError(result.error.message);
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted">
        <Link href="/dashboard/moderation" className="hover:text-navy">Moderation</Link>
        <span>/</span>
        <span className="text-navy font-medium">{cfg?.label}</span>
      </div>

      {/* Header card */}
      <div className="card p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <span className="text-4xl mt-1">{cfg?.emoji}</span>
            <div>
              <h1 className="text-xl font-bold text-navy">{cfg?.label}</h1>
              <p className="text-sm text-muted mt-0.5">
                {inc.address ?? "Location not specified"} · {dateTime(inc.created_at)}
              </p>
              <div className="flex gap-2 mt-2 flex-wrap">
                <Badge className={status.badge}>{status.label}</Badge>
                {inc.fast_track && <Badge className="badge-high">⚡ Fast-track · 3+ confirmations</Badge>}
                {inc.is_flagged && <Badge className="badge-flagged">⚠️ Flagged</Badge>}
                {inc.media_url  && <Badge className="badge-informational">📷 Has photo</Badge>}
              </div>
            </div>
          </div>
          <a
            href={mapsUrl(inc.latitude, inc.longitude)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline text-xs flex items-center gap-1 shrink-0"
          >
            📍 Open in Maps
          </a>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">

        {/* Left: content */}
        <div className="md:col-span-2 space-y-5">

          {/* Description */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Description</h2>
            {inc.description
              ? <p className="text-sm text-navy leading-relaxed">{inc.description}</p>
              : <p className="text-sm text-muted italic">No description provided.</p>
            }
          </div>

          {/* Photo */}
          {inc.media_url && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Photo evidence</h2>
              <div className="relative w-full h-56 rounded-lg overflow-hidden bg-gray-100">
                <Image
                  src={inc.media_url}
                  alt="Incident photo"
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 600px"
                />
              </div>
              <p className="text-xs text-muted mt-2">
                ✓ EXIF data stripped · stored in Supabase Storage
              </p>
            </div>
          )}

          {/* Moderation action */}
          {canModerate && !mayModerate && (
            <div className="card p-5"><p className="text-xs text-muted">View only: your role can't make changes.</p></div>
          )}
          {canModerate && mayModerate && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">
                Moderation decision
              </h2>

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="input resize-none h-20 mb-4"
                placeholder="Note (required to reject: why is this report false or a duplicate?)"
                maxLength={500}
              />

              {error && (
                <p className="text-danger text-sm mb-3">{error}</p>
              )}

              <div className="flex gap-3 flex-wrap">
                <button
                  onClick={() => setConfirm("verify_alert")}
                  disabled={busy}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  {busy && confirm === "verify_alert" ? <Spinner className="border-white/30 border-t-white" /> : "📢"} Verify &amp; create alert
                </button>
                <button
                  onClick={() => setConfirm("verify")}
                  disabled={busy}
                  className="btn-outline flex-1 flex items-center justify-center gap-2"
                >
                  {busy && confirm === "verify" ? <Spinner /> : "✅"} Verify only
                </button>
                <button
                  onClick={() => setConfirm("reject")}
                  disabled={busy || !noteOk}
                  title={noteOk ? undefined : "Add a note to reject"}
                  className="btn-danger flex-1 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {busy && confirm === "reject" ? <Spinner className="border-white/30 border-t-white" /> : "❌"} Reject
                </button>
              </div>
            </div>
          )}

          {/* Alerts created from this report */}
          {inc.status === "verified" && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-muted uppercase tracking-wide">
                  Alerts from this report
                </h2>
                {maySendAlert && (
                  <Link href={`/dashboard/alerts?incident=${inc.id}`} className="btn-primary text-xs">
                    📢 Create alert
                  </Link>
                )}
              </div>
              {linkedAlerts.length === 0 ? (
                <p className="text-sm text-muted">
                  No alert yet. Verifying only told the reporter; nearby users hear about it once you send an alert.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {linkedAlerts.map((a) => (
                    <div key={a.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-navy truncate">{a.title}</p>
                        <p className="text-xs text-muted">
                          {a.radius_km} km · {a.push_sent_count} notified · {timeAgo(a.created_at)}
                          {a.is_active ? "" : " · inactive"}
                        </p>
                      </div>
                      <Badge className={SEVERITY[a.severity].badge}>{SEVERITY[a.severity].label}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Already moderated */}
          {!canModerate && inc.moderated_at && (
            <div className="card p-5 bg-gray-50">
              <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-2">
                Moderation result
              </h2>
              <p className="text-sm text-navy">
                {status.label} · {dateTime(inc.moderated_at)}
              </p>
              {inc.moderation_note && (
                <p className="text-sm text-muted mt-1 italic">"{inc.moderation_note}"</p>
              )}
            </div>
          )}
        </div>

        {/* Right: metadata */}
        <div className="space-y-5">

          {/* Trust + confirmations */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Trust signals</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted">Trust score</span>
                <span className={`font-semibold ${
                  inc.trust_score >= 60 ? "text-success" :
                  inc.trust_score >= 30 ? "text-warning" : "text-danger"
                }`}>
                  {Math.round(inc.trust_score)} · {trustLabel(inc.trust_score)}
                </span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    inc.trust_score >= 60 ? "bg-success" :
                    inc.trust_score >= 30 ? "bg-warning" : "bg-danger"
                  }`}
                  style={{ width: `${inc.trust_score}%` }}
                />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Community confirms</span>
                <span className={`font-semibold ${inc.confirmation_count >= 3 ? "text-success" : "text-navy"}`}>
                  {inc.confirmation_count}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Has photo</span>
                <span className="font-semibold">{inc.media_url ? "Yes ✓" : "No"}</span>
              </div>
            </div>
          </div>

          {/* Reporter */}
          {rep && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Reporter</h2>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-navy flex items-center justify-center text-white text-xs font-bold">
                    {rep.full_name?.[0]?.toUpperCase() ?? "?"}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-navy">{rep.full_name ?? "Anonymous"}</p>
                    <p className="text-xs text-muted">{rep.phone_number}</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-border space-y-1.5">
                  {[
                    { label: "Reputation",       value: `${Math.round(rep.reputation_score)}`, className: repColor(rep.reputation_score) },
                    { label: "Total reports",    value: String(rep.report_count) },
                    { label: "Verified reports", value: String(rep.confirmed_reports), className: "text-success" },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between text-sm">
                      <span className="text-muted">{row.label}</span>
                      <span className={`font-semibold ${row.className ?? "text-navy"}`}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Location */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Location</h2>
            <p className="text-sm text-muted mb-3">{inc.address ?? "No address"}</p>
            <p className="text-xs text-muted font-mono">
              {inc.latitude.toFixed(5)}, {inc.longitude.toFixed(5)}
            </p>
            <a
              href={mapsUrl(inc.latitude, inc.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 text-xs text-info hover:underline block"
            >
              View on Google Maps →
            </a>
          </div>
        </div>
      </div>

      {/* Confirm modals */}
      {confirm === "verify" && (
        <ConfirmModal
          title="Verify this incident?"
          message={`This shows the incident on the public map and notifies the reporter (reputation +5). Nearby users are not alerted: use "Verify & create alert" for that.${note ? `\n\nNote: "${note}"` : ""}`}
          confirm="Yes, verify"
          variant="primary"
          onConfirm={() => handleModerate("verified")}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === "verify_alert" && (
        <ConfirmModal
          title="Verify and create an alert?"
          message={`This verifies the report (reporter reputation +5), then opens the alert composer prefilled from it. Nothing is sent to users until you press Broadcast there.${note ? `\n\nNote: "${note}"` : ""}`}
          confirm="Verify & continue"
          variant="primary"
          onConfirm={() => handleModerate("verified", true)}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === "reject" && (
        <ConfirmModal
          title="Reject this incident?"
          message={`This will mark the report as false and reduce the reporter's reputation score by 10.${note ? `\n\nNote: "${note}"` : ""}`}
          confirm="Yes, reject"
          variant="danger"
          onConfirm={() => handleModerate("rejected")}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
