import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, QrCode } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { BUILDINGS, findBuilding } from "@/lib/campus-data";

export const Route = createFileRoute("/qr")({
  head: () => ({ meta: [{ title: "QR Scan · Campus Navigator" }] }),
  component: QrPage,
});

function QrPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // BarcodeDetector is native on Chromium; provide graceful fallback.
    // @ts-expect-error experimental
    const BD = window.BarcodeDetector;
    if (!BD || !navigator.mediaDevices?.getUserMedia) {
      setSupported(false);
      return;
    }
    const detector = new BD({ formats: ["qr_code"] });
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const tick = async () => {
          if (stopped || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]) {
              const raw = codes[0].rawValue as string;
              // Support "mvgr:building:<id>" or a plain building id
              const id = raw.startsWith("mvgr:building:")
                ? raw.replace("mvgr:building:", "")
                : raw;
              if (findBuilding(id)) {
                stopped = true;
                stream?.getTracks().forEach((t) => t.stop());
                navigate({ to: "/building/$id", params: { id } });
                return;
              }
            }
          } catch { /* ignore per-frame */ }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) {
        setError("Could not access the camera.");
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [navigate]);

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-2xl px-4 pt-4">
        <div className="glass flex items-center gap-2 rounded-2xl px-2 py-1.5">
          <button onClick={() => navigate({ to: "/home" })} className="rounded-full p-2" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 px-1 text-sm font-semibold">
            <QrCode className="h-4 w-4" /> Scan campus QR
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-3xl bg-black/50 aspect-square relative">
          {supported ? (
            <>
              <video
                ref={videoRef}
                className="h-full w-full object-cover"
                muted
                playsInline
              />
              <div className="pointer-events-none absolute inset-8 rounded-3xl border-2 border-white/60" />
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
              This browser doesn't support live QR scanning. Please open the
              building link directly.
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-6 text-center text-sm text-white">
              {error}
            </div>
          )}
        </div>

        <p className="mt-3 text-center text-xs text-muted-foreground">
          Point at a building QR sticker. You can also pick one below:
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {BUILDINGS.slice(0, 6).map((b) => (
            <button
              key={b.id}
              onClick={() => navigate({ to: "/building/$id", params: { id: b.id } })}
              className="glass rounded-2xl p-3 text-left text-sm"
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
