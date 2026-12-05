"use client";
import { useState } from "react";
import useSWR from "swr";
import { usersApi } from "@/lib/api";
import {
  PageHeader, EmptyState, PageLoader,
  Pagination, ConfirmModal, Spinner,
} from "@/components/ui";
import { repColor, timeAgo } from "@/lib/utils";
import type { User } from "@/types";
import { useCan } from "@/lib/permissions";

const PAGE_SIZE = 25;

function UserRow({
  user,
  onBan,
  onUnban,
  canBan,
}: {
  user: User;
  onBan:   (u: User) => void;
  onUnban: (u: User) => void;
  canBan:  boolean;
}) {
  const initials = user.full_name
    ? user.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  return (
    <div className="grid grid-cols-12 gap-2 px-4 py-3 items-center hover:bg-gray-50 transition-colors border-b border-border last:border-0">
      {/* Avatar + name */}
      <div className="col-span-3 flex items-center gap-2 min-w-0">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
          user.is_banned ? "bg-gray-300" : "bg-navy"
        }`}>
          {initials}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-navy truncate">
            {user.full_name ?? "No name"}
          </p>
          <p className="text-xs text-muted truncate">{user.phone_number}</p>
        </div>
      </div>

      {/* Area + type */}
      <div className="col-span-2">
        <p className="text-sm text-navy truncate">{user.area ?? "—"}</p>
        <p className="text-xs text-muted capitalize">{user.user_type.replace(/_/g, " ")}</p>
      </div>

      {/* Reputation */}
      <div className="col-span-2 text-center">
        <span className={`text-sm font-bold ${repColor(user.reputation_score)}`}>
          {Math.round(user.reputation_score)}
        </span>
        <div className="w-full h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
          <div
            className={`h-full rounded-full ${
              user.reputation_score >= 70 ? "bg-success" :
              user.reputation_score >= 40 ? "bg-warning" : "bg-danger"
            }`}
            style={{ width: `${user.reputation_score}%` }}
          />
        </div>
      </div>

      {/* Reports */}
      <div className="col-span-2 text-center">
        <p className="text-sm font-semibold text-navy">{user.report_count}</p>
        <p className="text-xs text-muted">
          {user.confirmed_reports} verified
        </p>
      </div>

      {/* Status */}
      <div className="col-span-1 text-center">
        {user.is_banned ? (
          <span className="badge-rejected text-xs">Banned</span>
        ) : user.is_verified_reporter ? (
          <span className="badge-verified text-xs">Verified</span>
        ) : (
          <span className="text-xs text-muted">Active</span>
        )}
      </div>

      {/* Joined */}
      <div className="col-span-1">
        <p className="text-xs text-muted">{timeAgo(user.created_at)}</p>
      </div>

      {/* Action */}
      <div className="col-span-1 text-right">
        {!canBan ? null : user.is_banned ? (
          <button
            onClick={() => onUnban(user)}
            className="text-xs text-success hover:underline"
          >
            Unban
          </button>
        ) : (
          <button
            onClick={() => onBan(user)}
            className="text-xs text-danger hover:underline"
          >
            Ban
          </button>
        )}
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [query,  setQuery]  = useState("");
  const [offset, setOffset] = useState(0);
  const [banTarget,   setBanTarget]   = useState<User | null>(null);
  const [banReason,   setBanReason]   = useState("");
  const [unbanTarget, setUnbanTarget] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const canBan = useCan("banUsers");

  const swrKey = `users-${query}-${offset}`;
  const { data, isLoading, mutate } = useSWR(
    swrKey,
    () => usersApi.list({ search: query || undefined, limit: PAGE_SIZE, offset }),
    { revalidateOnFocus: false }
  );

  const users = data?.ok ? data.data.users : [];
  const total = data?.ok ? data.data.total  : 0;

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setQuery(search);
    setOffset(0);
  }

  async function handleBan() {
    if (!banTarget || !banReason.trim()) return;
    setBusy(true);
    await usersApi.ban(banTarget.id, banReason);
    setBusy(false);
    setBanTarget(null);
    setBanReason("");
    mutate();
  }

  async function handleUnban() {
    if (!unbanTarget) return;
    setBusy(true);
    await usersApi.unban(unbanTarget.id);
    setBusy(false);
    setUnbanTarget(null);
    mutate();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users"
        sub={`${total} registered users`}
      />

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3 max-w-md">
        <input
          className="input flex-1"
          placeholder="Search name or phone number…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn-primary px-5">
          Search
        </button>
        {query && (
          <button
            type="button"
            className="btn-outline px-4"
            onClick={() => { setSearch(""); setQuery(""); setOffset(0); }}
          >
            Clear
          </button>
        )}
      </form>

      <div className="card">
        {/* Table header */}
        <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-2.5 text-xs font-semibold text-muted uppercase tracking-wide bg-gray-50 border-b border-border">
          <div className="col-span-3">User</div>
          <div className="col-span-2">Area / Type</div>
          <div className="col-span-2 text-center">Reputation</div>
          <div className="col-span-2 text-center">Reports</div>
          <div className="col-span-1 text-center">Status</div>
          <div className="col-span-1">Joined</div>
          <div className="col-span-1 text-right">Action</div>
        </div>

        {isLoading ? (
          <PageLoader />
        ) : users.length === 0 ? (
          <EmptyState
            emoji="🔍"
            title="No users found"
            sub={query ? `No results for "${query}"` : "No users registered yet."}
          />
        ) : (
          users.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              onBan={setBanTarget}
              onUnban={setUnbanTarget}
              canBan={canBan}
            />
          ))
        )}

        <Pagination offset={offset} limit={PAGE_SIZE} total={total} onChange={setOffset} />
      </div>

      {/* Ban modal */}
      {banTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="card p-6 w-full max-w-sm mx-4 shadow-xl space-y-4">
            <h3 className="font-semibold text-navy text-lg">Ban user</h3>
            <p className="text-sm text-muted">
              Banning <span className="font-medium text-navy">
                {banTarget.full_name ?? banTarget.phone_number}
              </span> will prevent them from submitting reports or using the app.
            </p>
            <div>
              <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5">
                Reason <span className="text-danger">*</span>
              </label>
              <textarea
                className="input resize-none h-20"
                placeholder="Reason for ban (spam, false reports, abuse…)"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                maxLength={200}
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setBanTarget(null); setBanReason(""); }}
                className="btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleBan}
                disabled={busy || !banReason.trim()}
                className="btn-danger flex-1 flex items-center justify-center gap-2"
              >
                {busy ? <Spinner className="border-white/30 border-t-white" /> : "Ban user"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unban confirm */}
      {unbanTarget && (
        <ConfirmModal
          title="Unban this user?"
          message={`${unbanTarget.full_name ?? unbanTarget.phone_number} will be able to use SafeNaija again.`}
          confirm="Yes, unban"
          variant="primary"
          onConfirm={handleUnban}
          onCancel={() => setUnbanTarget(null)}
        />
      )}
    </div>
  );
}
