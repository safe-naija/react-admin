// ── KPI Card ──────────────────────────────────────────────────────────────────
interface KPIProps {
  label:   string;
  value:   string | number;
  emoji:   string;
  sub?:    string;
  accent?: "danger" | "warning" | "success" | "info";
}
export function KPICard({ label, value, emoji, sub, accent }: KPIProps) {
  const accentClass =
    accent === "danger"  ? "border-l-danger" :
    accent === "warning" ? "border-l-warning" :
    accent === "success" ? "border-l-success" :
    accent === "info"    ? "border-l-info"    : "border-l-navy";

  return (
    <div className={`card p-5 border-l-4 ${accentClass}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted font-medium uppercase tracking-wide">{label}</p>
          <p className="text-3xl font-bold text-navy mt-1">{value}</p>
          {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
        </div>
        <span className="text-2xl">{emoji}</span>
      </div>
    </div>
  );
}

// ── Status / Severity Badge ───────────────────────────────────────────────────
export function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={className}>{children}</span>;
}

// ── Empty state ───────────────────────────────────────────────────────────────
export function EmptyState({ emoji, title, sub }: { emoji: string; title: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <span className="text-5xl">{emoji}</span>
      <p className="font-semibold text-navy">{title}</p>
      {sub && <p className="text-sm text-muted max-w-xs">{sub}</p>}
    </div>
  );
}

// ── Spinner ───────────────────────────────────────────────────────────────────
export function Spinner({ className = "" }: { className?: string }) {
  return (
    <div className={`inline-block w-5 h-5 border-2 border-navy/20 border-t-navy rounded-full animate-spin ${className}`} />
  );
}

// ── Page loader ───────────────────────────────────────────────────────────────
export function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <Spinner className="w-8 h-8" />
    </div>
  );
}

// ── Skeleton row ─────────────────────────────────────────────────────────────
export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-4 border-b border-border animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-24" />
      <div className="h-4 bg-gray-200 rounded flex-1" />
      <div className="h-4 bg-gray-200 rounded w-16" />
      <div className="h-4 bg-gray-200 rounded w-20" />
    </div>
  );
}

// ── Pagination ────────────────────────────────────────────────────────────────
interface PaginationProps {
  offset:   number;
  limit:    number;
  total:    number;
  onChange: (offset: number) => void;
}
export function Pagination({ offset, limit, total, onChange }: PaginationProps) {
  const page  = Math.floor(offset / limit) + 1;
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-border text-sm text-muted">
      <span>Showing {offset + 1}–{Math.min(offset + limit, total)} of {total}</span>
      <div className="flex gap-2">
        <button
          onClick={() => onChange(Math.max(0, offset - limit))}
          disabled={page === 1}
          className="btn-outline px-3 py-1 text-xs disabled:opacity-40"
        >
          ← Prev
        </button>
        <span className="px-3 py-1 text-xs font-medium">{page} / {pages}</span>
        <button
          onClick={() => onChange(offset + limit)}
          disabled={page === pages}
          className="btn-outline px-3 py-1 text-xs disabled:opacity-40"
        >
          Next →
        </button>
      </div>
    </div>
  );
}

// ── Section header ────────────────────────────────────────────────────────────
export function PageHeader({
  title, sub, action
}: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold text-navy">{title}</h1>
        {sub && <p className="text-sm text-muted mt-0.5">{sub}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

// ── Confirm modal ─────────────────────────────────────────────────────────────
interface ConfirmProps {
  title:    string;
  message:  string;
  confirm:  string;
  variant?: "danger" | "primary";
  onConfirm: () => void;
  onCancel:  () => void;
}
export function ConfirmModal({ title, message, confirm, variant = "danger", onConfirm, onCancel }: ConfirmProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="card p-6 w-full max-w-sm mx-4 shadow-xl">
        <h3 className="font-semibold text-navy text-lg">{title}</h3>
        <p className="text-sm text-muted mt-2 leading-relaxed">{message}</p>
        <div className="flex gap-3 mt-5">
          <button onClick={onCancel}  className="btn-outline flex-1">Cancel</button>
          <button
            onClick={onConfirm}
            className={`flex-1 ${variant === "danger" ? "btn-danger" : "btn-primary"}`}
          >
            {confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
