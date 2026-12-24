import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  MapPin,
  Search,
  Sparkles,
  AlertTriangle,
  QrCode,
  Navigation2,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import {
  BUILDINGS,
  CAMPUS_NAME,
  CAMPUS_TAGLINE,
  CATEGORY_META,
  EVENTS,
} from "@/lib/campus-data";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [
      { title: "Home · Campus Navigator — MVGR College of Engineering" },
      {
        name: "description",
        content:
          "Smart indoor & outdoor navigation for MVGR College of Engineering — find departments, rooms, faculty, events and emergency help.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { session, isHydrated } = useAuth();
  const navigate = useNavigate();

  // After hydration, redirect unauthenticated visitors to login.
  // This runs in useEffect (not during render) to avoid React's
  // "setState during render" invariant which corrupts error boundaries.
  useEffect(() => {
    if (isHydrated && session.role === null) {
      navigate({ to: "/user/login", replace: true });
    }
  }, [isHydrated, session.role, navigate]);

  // Don't render content until we know the session state,
  // and don't render if we're about to redirect.
  if (!isHydrated || session.role === null) return null;

  const popular = ["cse", "library", "canteen", "auditorium", "medical", "sports"]
    .map((id) => BUILDINGS.find((b) => b.id === id)!)
    .filter(Boolean);

  return (
    <div className="min-h-screen pb-28">
      {/* Header */}
      <header className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10 opacity-70"
          style={{
            background:
              "radial-gradient(1000px 500px at 20% -10%, oklch(0.4 0.18 260 / 0.55), transparent 60%), radial-gradient(700px 400px at 100% 10%, oklch(0.5 0.2 195 / 0.35), transparent 60%)",
          }}
        />
        <div className="mx-auto max-w-3xl px-5 pt-10 pb-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-2" />
            {CAMPUS_TAGLINE}
          </div>
          <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">
            <span className="text-gradient">Campus Navigator</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Find your way anywhere inside {CAMPUS_NAME}.
          </p>

          <Link
            to="/search"
            className="glass mt-5 flex items-center gap-3 rounded-2xl px-4 py-3.5 transition hover:brightness-110"
          >
            <Search className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 text-left text-sm text-muted-foreground">
              Search buildings, rooms, faculty...
            </span>
            <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
              Ctrl+K
            </kbd>
          </Link>

          {/* Quick actions */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            <QuickAction to="/map" icon={<MapPin />} label="Map" />
            <QuickAction to="/assistant" icon={<Sparkles />} label="Assistant" />
            <QuickAction to="/qr" icon={<QrCode />} label="QR Scan" />
            <QuickAction
              to="/emergency"
              icon={<AlertTriangle />}
              label="SOS"
              tone="danger"
            />
          </div>
        </div>
      </header>

      {/* Popular destinations */}
      <section className="mx-auto max-w-3xl px-5 pt-2">
        <SectionHeader title="Popular destinations" href="/map" />
        <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
          {popular.map((b) => {
            const meta = CATEGORY_META[b.category];
            return (
              <Link
                key={b.id}
                to="/building/$id"
                params={{ id: b.id }}
                className="glass group relative flex w-[220px] shrink-0 snap-start flex-col justify-between rounded-2xl p-4"
              >
                <div
                  className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl text-lg"
                  style={{ background: meta.color + "22", color: meta.color }}
                >
                  {meta.emoji}
                </div>
                <div>
                  <div className="text-sm font-semibold">{b.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {meta.label}
                    {b.floors ? " · " + b.floors + " floors" : ""}
                  </div>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs text-brand">
                  Navigate <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Events */}
      <section className="mx-auto max-w-3xl px-5 pt-6">
        <SectionHeader title="Happening on campus" href="/events" />
        <div className="space-y-2.5">
          {EVENTS.slice(0, 3).map((e) => (
            <Link
              key={e.id}
              to="/events"
              className="glass flex items-center gap-3 rounded-2xl p-3.5"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/15 text-brand">
                <Calendar className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="truncate text-sm font-semibold">{e.title}</div>
                <div className="text-xs text-muted-foreground">
                  {e.when} · {e.where}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>

      {/* Big navigate CTA */}
      <section className="mx-auto max-w-3xl px-5 pt-6">
        <Link
          to="/map"
          search={{ to: undefined }}
          className="brand-gradient relative flex items-center justify-between overflow-hidden rounded-3xl p-5 text-brand-foreground shadow-xl"
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest opacity-80">
              Live map
            </div>
            <div className="mt-1 text-lg font-semibold">Open campus map</div>
            <div className="text-xs opacity-80">
              Turn-by-turn walking navigation
            </div>
          </div>
          <div className="rounded-full bg-white/20 p-3">
            <Navigation2 className="h-6 w-6" />
          </div>
        </Link>
      </section>

      <BottomNav />
    </div>
  );
}

function QuickAction({
  to,
  icon,
  label,
  tone,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  tone?: "danger";
}) {
  return (
    <Link
      to={to as never}
      className={
        "glass flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-xs font-medium transition hover:brightness-110 " +
        (tone === "danger" ? "text-destructive" : "text-foreground")
      }
    >
      <span
        className={
          "flex h-9 w-9 items-center justify-center rounded-xl " +
          (tone === "danger"
            ? "bg-destructive/15 text-destructive"
            : "bg-brand/15 text-brand")
        }
      >
        {icon}
      </span>
      {label}
    </Link>
  );
}

function SectionHeader({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-2.5 mt-4 flex items-center justify-between">
      <h2 className="text-sm font-semibold text-muted-foreground">{title}</h2>
      <Link
        to={href as never}
        className="text-xs text-brand hover:underline"
      >
        See all
      </Link>
    </div>
  );
}
