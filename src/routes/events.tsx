import { createFileRoute } from "@tanstack/react-router";
import { BottomNav } from "@/components/BottomNav";
import { EVENTS } from "@/lib/campus-data";
import { Calendar, MapPin } from "lucide-react";

export const Route = createFileRoute("/events")({
  head: () => ({ meta: [{ title: "Events · Campus Navigator" }] }),
  component: EventsPage,
});

const catColor: Record<string, string> = {
  hackathon: "oklch(0.72 0.18 245)",
  placement: "oklch(0.75 0.17 155)",
  workshop: "oklch(0.82 0.16 85)",
  seminar: "oklch(0.76 0.17 195)",
  cultural: "oklch(0.7 0.2 320)",
};

function EventsPage() {
  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-2xl px-5 pt-8">
        <h1 className="text-2xl font-semibold">Campus events</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Hackathons, workshops, placements and announcements.
        </p>

        <div className="mt-6 space-y-3">
          {EVENTS.map((e) => {
            const c = catColor[e.category] ?? "oklch(0.72 0.18 245)";
            return (
              <article
                key={e.id}
                className="glass overflow-hidden rounded-3xl"
              >
                <div className="p-4">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className="rounded-full px-2 py-0.5 font-semibold uppercase tracking-widest"
                      style={{ background: `${c}22`, color: c }}
                    >
                      {e.category}
                    </span>
                    <span className="text-muted-foreground inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {e.when}
                    </span>
                    <span className="text-muted-foreground inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {e.where}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-semibold">{e.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {e.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
