import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Mic, ArrowLeft, Navigation2 } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { BUILDINGS, CATEGORY_META } from "@/lib/campus-data";
import { searchCampus } from "@/lib/maps/search";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [{ title: "Search · Campus Navigator" }],
  }),
  component: SearchPage,
});

function SearchPage() {
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
    try {
      const r = JSON.parse(localStorage.getItem("cn.recent") ?? "[]");
      if (Array.isArray(r)) setRecent(r);
    } catch { /* ignore */ }
  }, []);

  const results = useMemo(
    () => searchCampus(q).map((r) => r.building),
    [q],
  );

  const record = (id: string) => {
    const next = [id, ...recent.filter((x) => x !== id)].slice(0, 6);
    setRecent(next);
    localStorage.setItem("cn.recent", JSON.stringify(next));
  };

  const startVoice = () => {
    // @ts-expect-error vendor prefix
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Voice search is not supported in this browser.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-IN";
    rec.onresult = (e: any) => setQ(e.results[0][0].transcript);
    rec.start();
  };

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-2xl px-4 pt-4">
        <div className="glass flex items-center gap-2 rounded-2xl px-2 py-1.5">
          <button
            onClick={() => navigate({ to: "/home" })}
            className="rounded-full p-2"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Building, room, department, faculty…"
            className="flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            onClick={startVoice}
            className="rounded-full bg-brand/20 p-2 text-brand"
            aria-label="Voice search"
          >
            <Mic className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        {!q && (
          <>
            <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
              {Object.entries(CATEGORY_META).map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => setQ(meta.label)}
                  className="glass flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs"
                >
                  <span>{meta.emoji}</span>
                  {meta.label}
                </button>
              ))}
            </div>

            {recent.length > 0 && (
              <div className="mt-6">
                <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Recent
                </div>
                <div className="space-y-2">
                  {recent
                    .map((id) => BUILDINGS.find((b) => b.id === id))
                    .filter(Boolean)
                    .map((b) => (
                      <ResultRow key={b!.id} b={b!} onGo={() => record(b!.id)} />
                    ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                All buildings
              </div>
              <div className="space-y-2">
                {BUILDINGS.map((b) => (
                  <ResultRow key={b.id} b={b} onGo={() => record(b.id)} />
                ))}
              </div>
            </div>
          </>
        )}

        {q && (
          <div className="mt-4 space-y-2">
            {results.length === 0 && (
              <div className="glass rounded-2xl p-6 text-center text-sm text-muted-foreground">
                No results for “{q}”. Try a department or building name.
              </div>
            )}
            {results.map((b) => (
              <ResultRow key={b.id} b={b} onGo={() => record(b.id)} />
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

function ResultRow({
  b,
  onGo,
}: {
  b: (typeof BUILDINGS)[number];
  onGo: () => void;
}) {
  const meta = CATEGORY_META[b.category];
  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-3">
      <Link
        to="/building/$id"
        params={{ id: b.id }}
        onClick={onGo}
        className="flex flex-1 items-center gap-3 min-w-0"
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `${meta.color}22`, color: meta.color }}
        >
          {meta.emoji}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{b.name}</div>
          <div className="truncate text-xs text-muted-foreground">
            {meta.label}
            {b.departments ? ` · ${b.departments.join(", ")}` : ""}
          </div>
        </div>
      </Link>
      <Link
        to="/map"
        search={{ to: b.id }}
        onClick={onGo}
        className="flex items-center gap-1 rounded-full bg-brand/15 px-3 py-1.5 text-xs font-semibold text-brand"
      >
        <Navigation2 className="h-3.5 w-3.5" /> Go
      </Link>
    </div>
  );
}
