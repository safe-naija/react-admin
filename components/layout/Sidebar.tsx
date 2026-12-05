"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { can, type Permission } from "@/lib/permissions";

const NAV: { href: string; label: string; emoji: string; needs?: Permission }[] = [
  { href: "/dashboard",           label: "Dashboard",   emoji: "📊" },
  { href: "/dashboard/moderation",label: "Moderation",  emoji: "🔍" },
  { href: "/dashboard/alerts",    label: "Alerts",      emoji: "📢" },
  { href: "/dashboard/users",     label: "Users",       emoji: "👥" },
  { href: "/dashboard/audit",     label: "Audit log",   emoji: "📋", needs: "viewAudit" },
];

export function Sidebar() {
  const pathname   = usePathname();
  const { session, logout } = useAuth();

  return (
    <aside className="w-56 min-h-screen bg-navy flex flex-col shrink-0">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-danger flex items-center justify-center text-white text-sm font-bold shadow-lg">
            ✦
          </div>
          <div>
            <p className="text-white text-sm font-semibold leading-tight">SafeNaija</p>
            <p className="text-white/40 text-xs">Admin dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.filter((item) => !item.needs || can(session?.role, item.needs)).map((item) => {
          const active = pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-white/15 text-white font-medium"
                  : "text-white/60 hover:bg-white/8 hover:text-white"
              }`}
            >
              <span className="text-base w-5 text-center">{item.emoji}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Admin profile + logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="px-3 py-2 mb-1">
          <p className="text-white text-xs font-medium truncate">
            {session?.fullName ?? "Admin"}
          </p>
          <p className="text-white/40 text-xs truncate">{session?.email}</p>
          <span className="inline-block mt-1 text-xs text-white/40 bg-white/10 px-2 py-0.5 rounded-full capitalize">
            {session?.role?.replace("_", " ")}
          </span>
        </div>
        <button
          onClick={logout}
          className="w-full text-left px-3 py-2 text-xs text-white/50 hover:text-white hover:bg-white/8 rounded-lg transition-colors"
        >
          Sign out →
        </button>
      </div>
    </aside>
  );
}
