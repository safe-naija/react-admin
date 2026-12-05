"use client";
import { useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { incidentsApi } from "@/lib/api";
import {
  PageHeader, EmptyState, SkeletonRow,
  Pagination, Badge,
} from "@/components/ui";
import { STATUS, INCIDENT_TYPES, timeAgo } from "@/lib/utils";
import type { IncidentStatus } from "@/types";

const STATUS_TABS: { key: IncidentStatus | "all"; label: string; emoji: string }[] = [
  { key: "all",          label: "All",          emoji: "📋" },
  { key: "pending",      label: "Pending",      emoji: "🔍" },
  { key: "under_review", label: "Under review", emoji: "👁️" },
  { key: "flagged",      label: "Flagged",      emoji: "⚠️" },
  { key: "verified",     label: "Verified",     emoji: "✅" },
  { key: "rejected",     label: "Rejected",     emoji: "❌" },
];

const PAGE_SIZE = 20;

export default function ModerationPage() {
  const [tab,    setTab]    = useState<IncidentStatus | "all">("pending");
  const [offset, setOffset] = useState(0);

  const swrKey = `incidents-${tab}-${offset}`;
  const { data, isLoading, mutate } = useSWR(
    swrKey,
    () => incidentsApi.queue({
      status: tab === "all" ? undefined : tab,
      limit:  PAGE_SIZE,
      offset,
    }),
    { revalidateOnFocus: true, refreshInterval: 30_000 }
  );

  const incidents = data?.ok ? data.data.incidents : [];
  const total     = data?.ok ? data.data.total     : 0;
  // A failed request must not look like an empty queue.
  const loadError = data && !data.ok ? data.error.message : null;

  function handleTabChange(key: IncidentStatus | "all") {
    setTab(key);
    setOffset(0);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Moderation queue"
        sub="Review and verify incoming incident reports"
        action={
          <div className="flex items-center gap-2 text-sm text-muted">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse inline-block" />
            Live · refreshes every 30s
          </div>
        }
      />

      {/* Status tabs */}
      <div className="card">
        <div className="flex overflow-x-auto border-b border-border">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => handleTabChange(t.key)}
              className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                tab === t.key
                  ? "border-navy text-navy"
                  : "border-transparent text-muted hover:text-navy"
              }`}
            >
              <span>{t.emoji}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* Table header */}
        <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-2 text-xs font-semibold text-muted uppercase tracking-wide bg-gray-50 border-b border-border">
          <div className="col-span-3">Type / Location</div>
          <div className="col-span-3">Description</div>
          <div className="col-span-1 text-center">Confirms</div>
          <div className="col-span-1 text-center">Trust</div>
          <div className="col-span-1 text-center">Photo</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-1">Time</div>
          <div className="col-span-1 text-right">Action</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-border">
          {isLoading
            ? [...Array(6)].map((_, i) => <SkeletonRow key={i} />)
            : loadError
            ? <EmptyState emoji="⚠️" title="Could not load incidents" sub={loadError} />
            : incidents.length === 0
            ? <EmptyState emoji="✅" title="Nothing here" sub="No incidents in this category." />
            : incidents.map((inc) => {
                const cfg    = INCIDENT_TYPES[inc.incident_type];
                const status = STATUS[inc.status];
                return (
                  <Link
                    key={inc.id}
                    href={`/dashboard/moderation/${inc.id}`}
                    className="grid grid-cols-12 gap-2 px-4 py-3.5 hover:bg-gray-50 transition-colors items-center group"
                  >
                    {/* Type + location */}
                    <div className="col-span-3 flex items-start gap-2 min-w-0">
                      <span className="text-xl mt-0.5 shrink-0">{cfg?.emoji}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy truncate">{cfg?.label}</p>
                        <p className="text-xs text-muted truncate">
                          {inc.address ?? "Unknown location"}
                        </p>
                      </div>
                    </div>

                    {/* Description */}
                    <div className="col-span-3">
                      <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                        {inc.description ?? <span className="italic">No description</span>}
                      </p>
                    </div>

                    {/* Confirms */}
                    <div className="col-span-1 text-center">
                      <span className={`text-sm font-semibold ${
                        inc.confirmation_count >= 3 ? "text-success" : "text-muted"
                      }`}>
                        {inc.confirmation_count}
                      </span>
                    </div>

                    {/* Trust score */}
                    <div className="col-span-1 text-center">
                      <span className={`text-sm font-semibold ${
                        inc.trust_score >= 60 ? "text-success" :
                        inc.trust_score >= 30 ? "text-warning" : "text-danger"
                      }`}>
                        {Math.round(inc.trust_score)}
                      </span>
                    </div>

                    {/* Photo */}
                    <div className="col-span-1 text-center text-base">
                      {inc.media_url ? "📷" : <span className="text-muted text-xs">—</span>}
                    </div>

                    {/* Status */}
                    <div className="col-span-1">
                      <Badge className={status.badge}>{status.label}</Badge>
                      {inc.fast_track && <Badge className="badge-high ml-1">⚡ Fast-track</Badge>}
                    </div>

                    {/* Time */}
                    <div className="col-span-1">
                      <p className="text-xs text-muted">{timeAgo(inc.created_at)}</p>
                    </div>

                    {/* Action arrow */}
                    <div className="col-span-1 text-right">
                      <span className="text-muted group-hover:text-navy transition-colors text-sm">→</span>
                    </div>
                  </Link>
                );
              })
          }
        </div>

        <Pagination offset={offset} limit={PAGE_SIZE} total={total} onChange={setOffset} />
      </div>
    </div>
  );
}
