import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import {
  User as UserIcon,
  Heart,
  History,
  Settings,
  Bell,
  Moon,
  Accessibility,
  LogIn,
} from "lucide-react";
import { BUILDINGS } from "@/lib/campus-data";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile · Campus Navigator" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const [recent, setRecent] = useState<string[]>([]);

  function handleLogout() {
    logout();
    navigate({ to: "/", replace: true });
  }
  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem("cn.recent") ?? "[]");
      if (Array.isArray(r)) setRecent(r);
    } catch { /* ignore */ }
  }, []);

  const recentBs = recent
    .map((id) => BUILDINGS.find((b) => b.id === id))
    .filter(Boolean);

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-2xl px-5 pt-8">
        <div className="glass flex items-center gap-4 rounded-3xl p-5">
          <div className="brand-gradient flex h-16 w-16 items-center justify-center rounded-2xl text-brand-foreground">
            <UserIcon className="h-8 w-8" />
          </div>
          <div className="flex-1">
            <div className="text-lg font-semibold">
              {session.role === "student" ? (session.name ?? "Student") : "Guest User"}
            </div>
            <div className="text-xs text-muted-foreground">
              {session.role === "student" && session.email
                ? session.email
                : session.role === "guest"
                  ? "Browsing as guest"
                  : "Sign in to save favorites and history"}
            </div>
          </div>
          {session.role !== null ? (
            <button
              onClick={handleLogout}
              className="rounded-full bg-red-500/20 p-2 text-red-400"
              title="Logout"
            >
              <LogIn className="h-4 w-4 rotate-180" />
            </button>
          ) : (
            <Link to="/user/login" className="rounded-full bg-brand/20 p-2 text-brand">
              <LogIn className="h-4 w-4" />
            </Link>
          )}
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2">
          <Stat label="Favorites" value="0" icon={<Heart className="h-4 w-4" />} />
          <Stat label="Recent" value={String(recent.length)} icon={<History className="h-4 w-4" />} />
          <Stat label="Trips" value="0" icon={<Bell className="h-4 w-4" />} />
        </div>

        <Section title="Recent">
          {recentBs.length === 0 && (
            <div className="text-sm text-muted-foreground">No recent searches yet.</div>
          )}
          {recentBs.map((b) => (
            <Link
              key={b!.id}
              to="/building/$id"
              params={{ id: b!.id }}
              className="flex items-center justify-between rounded-xl px-2 py-2 hover:bg-white/5"
            >
              <span className="text-sm">{b!.name}</span>
              <span className="text-xs text-muted-foreground">Open</span>
            </Link>
          ))}
        </Section>

        <Section title="Settings">
          <SettingRow icon={<Moon className="h-4 w-4" />} label="Appearance" value="Dark" />
          <SettingRow icon={<Bell className="h-4 w-4" />} label="Notifications" value="On" />
          <SettingRow icon={<Accessibility className="h-4 w-4" />} label="Wheelchair mode" value="Off" />
          <SettingRow icon={<Settings className="h-4 w-4" />} label="Voice guidance" value="English" />
        </Section>
      </div>
      <BottomNav />
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-3 text-center">
      <div className="mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-brand/15 text-brand">
        {icon}
      </div>
      <div className="text-lg font-semibold">{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </div>
      <div className="glass rounded-2xl p-2">{children}</div>
    </div>
  );
}

function SettingRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl px-2 py-2.5">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-muted-foreground">
          {icon}
        </span>
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-xs text-muted-foreground">{value}</span>
    </div>
  );
}
