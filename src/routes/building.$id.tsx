import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Navigation2, Phone, Clock, Building2, Users } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { CATEGORY_META, findBuilding, type Building } from "@/lib/campus-data";

export const Route = createFileRoute("/building/$id")({
  loader: ({ params }): Building => {
    const b = findBuilding(params.id);
    if (!b) throw notFound();
    return b;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Building"} · Campus Navigator` },
      { name: "description", content: loaderData?.description ?? "" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="p-8 text-center text-sm text-muted-foreground">
      {error.message}
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-8 text-center text-sm text-muted-foreground">
      Building not found.
    </div>
  ),
  component: BuildingPage,
});

function BuildingPage() {
  const b = Route.useLoaderData() as Building;
  const navigate = useNavigate();
  const meta = CATEGORY_META[b.category];

  const floors = b.floors ?? 0;

  return (
    <div className="min-h-screen pb-28">
      {/* Hero */}
      <div
        className="relative h-56"
        style={{
          background: `linear-gradient(160deg, ${meta.color}55, oklch(0.16 0.02 260) 70%)`,
        }}
      >
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <button
            onClick={() => navigate({ to: "/map", search: { to: undefined } })}
            className="glass rounded-full p-2"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span
            className="glass rounded-full px-3 py-1 text-xs font-semibold"
            style={{ color: meta.color }}
          >
            {meta.emoji} {meta.label}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            {b.short}
          </div>
          <h1 className="mt-1 text-2xl font-semibold">{b.name}</h1>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-5 pt-4">
        <p className="text-sm text-muted-foreground">{b.description}</p>

        {/* Quick facts */}
        <div className="mt-5 grid grid-cols-2 gap-2">
          {b.hours && (
            <Fact icon={<Clock className="h-4 w-4" />} label="Hours" value={b.hours} />
          )}
          {b.contact && (
            <Fact icon={<Phone className="h-4 w-4" />} label="Contact" value={b.contact} />
          )}
          {floors > 0 && (
            <Fact icon={<Building2 className="h-4 w-4" />} label="Floors" value={`${floors}`} />
          )}
          {b.occupancy && (
            <Fact
              icon={<Users className="h-4 w-4" />}
              label="Crowd"
              value={b.occupancy}
            />
          )}
        </div>

        {b.departments && (
          <>
            <h2 className="mt-6 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Departments
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {b.departments.map((d: string) => (
                <span key={d} className="glass rounded-full px-3 py-1.5 text-xs">
                  {d}
                </span>
              ))}
            </div>
          </>
        )}

        {floors > 0 && (
          <>
            <h2 className="mt-6 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Indoor floors
            </h2>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Array.from({ length: floors }).map((_, i) => (
                <div key={i} className="glass rounded-2xl p-3 text-center">
                  <div className="text-xs text-muted-foreground">Floor</div>
                  <div className="text-lg font-semibold">{i === 0 ? "G" : i}</div>
                  <div className="mt-1 text-[10px] text-muted-foreground">
                    Rooms · Labs · WC
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Indoor plans appear here once you upload floor GeoJSON for this
              building.
            </p>
          </>
        )}

        {/* CTA */}
        <div className="sticky bottom-24 mt-8">
          <Link
            to="/map"
            search={{ to: b.id }}
            className="brand-gradient flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-brand-foreground shadow-xl"
          >
            <Navigation2 className="h-4 w-4" /> Navigate here
          </Link>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}

function Fact({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="glass rounded-2xl p-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold capitalize">{value}</div>
    </div>
  );
}
