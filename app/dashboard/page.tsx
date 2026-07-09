"use client";
import useSWR from "swr";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import { dashboardApi, incidentsApi } from "@/lib/api";
import { KPICard, PageLoader, SkeletonRow } from "@/components/ui";
import { timeAgo } from "@/lib/utils";
import { STATUS, INCIDENT_TYPES } from "@/lib/utils";
import type { DashboardStats, Incident } from "@/types";

// Mock weekly chart data — replace with real endpoint in Phase 2
const WEEKLY = [
  { day: "Mon", reports: 4,  verified: 3  },
  { day: "Tue", reports: 7,  verified: 5  },
  { day: "Wed", reports: 5,  verified: 4  },
  { day: "Thu", reports: 11, verified: 8  },
  { day: "Fri", reports: 9,  verified: 7  },
  { day: "Sat", reports: 14, verified: 11 },
  { day: "Sun", reports: 6,  verified: 5  },
];

export default function DashboardPage() {
  const { data: statsData, isLoading: statsLoading } =
    useSWR("admin-stats", () => dashboardApi.stats(), { refreshInterval: 30_000 });

  const { data: queueData, isLoading: queueLoading } =
    useSWR("queue-preview", () => incidentsApi.queue({ status: "pending", limit: 5 }));

  const stats: DashboardStats | null =
    statsData?.ok ? statsData.data.stats : null;

  const pending: Incident[] =
    queueData?.ok ? queueData.data.incidents : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-navy">Dashboard</h1>
        <p className="text-sm text-muted mt-0.5">
          SafeNaija Phase 1 · Ibadan Pilot
        </p>
      </div>

      {/* KPI grid */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse h-24 bg-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            label="Pending review"
            value={stats?.pending_incidents ?? 0}
            emoji="🔍"
            sub="In moderation queue"
            accent={stats && stats.pending_incidents > 10 ? "danger" : "warning"}
          />
          <KPICard
            label="Verified today"
            value={stats?.verified_today ?? 0}
            emoji="✅"
            sub="Incidents approved"
            accent="success"
          />
          <KPICard
            label="Active alerts"
            value={stats?.active_alerts ?? 0}
            emoji="📢"
            sub="Live broadcasts"
            accent="info"
          />
          <KPICard
            label="Avg response"
            value={`${stats?.avg_response_min ?? 0}m`}
            emoji="⚡"
            sub="Time to moderate"
            accent={stats && stats.avg_response_min < 15 ? "success" : "warning"}
          />
        </div>
      )}

      {/* Second row */}
      {!statsLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <KPICard
            label="Total incidents"
            value={stats?.total_incidents ?? 0}
            emoji="📍"
            sub="All time"
          />
          <KPICard
            label="Total users"
            value={stats?.total_users ?? 0}
            emoji="👤"
            sub="Registered"
          />
          <KPICard
            label="New users today"
            value={stats?.new_users_today ?? 0}
            emoji="🆕"
            sub="Signed up today"
            accent="info"
          />
        </div>
      )}

      {/* Chart + queue */}
      <div className="grid lg:grid-cols-5 gap-6">

        {/* Weekly activity chart */}
        <div className="card p-5 lg:col-span-3">
          <h2 className="font-semibold text-navy text-sm mb-4">
            Reports this week
          </h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={WEEKLY} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3E5E9" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9AA4B2" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9AA4B2" }} axisLine={false} tickLine={false} width={24} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: "1px solid #E3E5E9", fontSize: 12 }}
                cursor={{ fill: "#F7F8FA" }}
              />
              <Bar dataKey="reports"  name="Submitted" fill="#D1D9E6" radius={[4,4,0,0]} />
              <Bar dataKey="verified" name="Verified"  fill="#0A1628"  radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <span className="w-3 h-3 rounded-sm bg-navy-light inline-block" /> Submitted
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <span className="w-3 h-3 rounded-sm bg-navy inline-block" /> Verified
            </span>
          </div>
        </div>

        {/* Pending queue preview */}
        <div className="card lg:col-span-2 flex flex-col">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-navy text-sm">Pending queue</h2>
            <Link
              href="/dashboard/moderation"
              className="text-xs text-info hover:underline"
            >
              View all →
            </Link>
          </div>

          <div className="flex-1 divide-y divide-border">
            {queueLoading
              ? [...Array(4)].map((_, i) => <SkeletonRow key={i} />)
              : pending.length === 0
              ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <span className="text-3xl">✅</span>
                  <p className="text-sm text-muted">Queue is clear</p>
                </div>
              )
              : pending.map((inc) => {
                  const cfg = INCIDENT_TYPES[inc.incident_type];
                  return (
                    <Link
                      key={inc.id}
                      href={`/dashboard/moderation/${inc.id}`}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-xl">{cfg?.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-navy truncate">
                          {cfg?.label}
                        </p>
                        <p className="text-xs text-muted truncate">
                          {inc.address ?? "Unknown location"} · {timeAgo(inc.created_at)}
                        </p>
                      </div>
                      <span className="text-xs text-muted shrink-0">→</span>
                    </Link>
                  );
                })
            }
          </div>
        </div>
      </div>
    </div>
  );
}
