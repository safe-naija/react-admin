"use client";
import useSWR from "swr";
import { auditApi } from "@/lib/api";
import { PageHeader, EmptyState, PageLoader } from "@/components/ui";
import { dateTime } from "@/lib/utils";
import type { AuditLog } from "@/types";
import { useCan } from "@/lib/permissions";

const ACTION_CONFIG: Record<string, { label: string; emoji: string; className: string }> = {
  "incident.verified":   { label: "Incident verified",   emoji: "✅", className: "text-success" },
  "incident.rejected":   { label: "Incident rejected",   emoji: "❌", className: "text-danger"  },
  "alert.create":        { label: "Alert broadcast",     emoji: "📢", className: "text-info"    },
  "alert.deactivate":    { label: "Alert deactivated",   emoji: "🔕", className: "text-muted"   },
  "user.ban":            { label: "User banned",         emoji: "🚫", className: "text-danger"  },
  "user.unban":          { label: "User unbanned",       emoji: "✅", className: "text-success" },
};

function LogRow({ log }: { log: AuditLog }) {
  const cfg = ACTION_CONFIG[log.action] ?? {
    label:     log.action,
    emoji:     "📋",
    className: "text-muted",
  };

  return (
    <div className="grid grid-cols-12 gap-3 px-5 py-3.5 border-b border-border last:border-0 hover:bg-gray-50 transition-colors items-start">
      {/* Action */}
      <div className="col-span-3 flex items-center gap-2">
        <span className="text-base shrink-0">{cfg.emoji}</span>
        <span className={`text-sm font-medium ${cfg.className}`}>{cfg.label}</span>
      </div>

      {/* Admin */}
      <div className="col-span-2">
        <p className="text-sm text-navy truncate">
          {log.admin?.full_name ?? "System"}
        </p>
        <p className="text-xs text-muted truncate">{log.admin?.email}</p>
      </div>

      {/* Entity */}
      <div className="col-span-2">
        <span className="text-xs bg-gray-100 text-muted px-2 py-0.5 rounded font-mono capitalize">
          {log.entity_type}
        </span>
      </div>

      {/* Details */}
      <div className="col-span-3">
        {log.after_state && (
          <pre className="text-xs text-muted bg-gray-50 rounded p-1.5 overflow-hidden max-h-16 leading-relaxed">
            {JSON.stringify(log.after_state, null, 1).slice(0, 180)}
          </pre>
        )}
      </div>

      {/* IP */}
      <div className="col-span-1">
        <p className="text-xs text-muted font-mono">{log.ip_address ?? "—"}</p>
      </div>

      {/* Time */}
      <div className="col-span-1 text-right">
        <p className="text-xs text-muted">{dateTime(log.created_at)}</p>
      </div>
    </div>
  );
}

export default function AuditPage() {
  const allowed = useCan("viewAudit");
  const { data, isLoading } = useSWR(
    allowed ? "audit-logs" : null,
    () => auditApi.list(100),
    { revalidateOnFocus: true }
  );

  const logs: AuditLog[] = data?.ok ? data.data.logs : [];

  if (!allowed) {
    return (
      <div className="space-y-5">
        <PageHeader title="Audit log" sub="Immutable record of all admin actions" />
        <EmptyState emoji="🔒" title="Super admins only" sub="Ask a super admin if you need to check an action." />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit log"
        sub="Immutable record of all admin actions"
        action={
          <span className="text-xs text-muted bg-warning-bg border border-warning-border px-3 py-1.5 rounded-lg">
            🔒 Read-only · Never editable
          </span>
        }
      />

      <div className="card">
        {/* Header */}
        <div className="hidden md:grid grid-cols-12 gap-3 px-5 py-2.5 text-xs font-semibold text-muted uppercase tracking-wide bg-gray-50 border-b border-border">
          <div className="col-span-3">Action</div>
          <div className="col-span-2">Admin</div>
          <div className="col-span-2">Entity type</div>
          <div className="col-span-3">Details</div>
          <div className="col-span-1">IP</div>
          <div className="col-span-1 text-right">Time</div>
        </div>

        {isLoading ? (
          <PageLoader />
        ) : logs.length === 0 ? (
          <EmptyState emoji="📋" title="No audit logs yet" sub="Admin actions will appear here." />
        ) : (
          logs.map((log) => <LogRow key={log.id} log={log} />)
        )}

        {logs.length === 100 && (
          <div className="px-5 py-3 border-t border-border text-xs text-muted text-center">
            Showing the 100 most recent entries
          </div>
        )}
      </div>
    </div>
  );
}
