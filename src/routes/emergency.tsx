import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Phone, MapPin } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { BUILDINGS, EMERGENCY_CONTACTS } from "@/lib/campus-data";

export const Route = createFileRoute("/emergency")({
  head: () => ({ meta: [{ title: "Emergency · Campus Navigator" }] }),
  component: EmergencyPage,
});

function EmergencyPage() {
  const navigate = useNavigate();
  const helpBuildings = BUILDINGS.filter(
    (b) => b.category === "medical" || b.id === "main",
  );
  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-2xl px-5 pt-6">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate({ to: "/home" })} className="rounded-full p-2" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="text-xs uppercase tracking-widest text-destructive">
            Emergency
          </div>
        </div>

        <div
          className="mt-3 rounded-3xl p-5 text-white"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.55 0.24 22), oklch(0.65 0.24 25))",
          }}
        >
          <h1 className="text-2xl font-semibold">Need help right now?</h1>
          <p className="mt-1 text-sm opacity-90">
            Call campus security or use one of the emergency numbers below.
          </p>
        </div>

        <div className="mt-5 space-y-2">
          {EMERGENCY_CONTACTS.map((c) => (
            <a
              key={c.label}
              href={`tel:${c.phone.replace(/\s+/g, "")}`}
              className="glass flex items-center justify-between rounded-2xl p-4"
            >
              <div>
                <div className="text-sm font-semibold">{c.label}</div>
                <div className="text-xs text-muted-foreground">{c.phone}</div>
              </div>
              <span className="brand-gradient flex h-10 w-10 items-center justify-center rounded-full text-brand-foreground">
                <Phone className="h-4 w-4" />
              </span>
            </a>
          ))}
        </div>

        <h2 className="mt-8 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Nearest help
        </h2>
        <div className="mt-2 space-y-2">
          {helpBuildings.map((b) => (
            <Link
              key={b.id}
              to="/map"
              search={{ to: b.id }}
              className="glass flex items-center justify-between rounded-2xl p-4"
            >
              <div>
                <div className="text-sm font-semibold">{b.name}</div>
                <div className="text-xs text-muted-foreground">
                  {b.description}
                </div>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand">
                <MapPin className="h-3.5 w-3.5" /> Go
              </span>
            </Link>
          ))}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
