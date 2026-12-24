import { Component, useEffect, useState, type ReactNode } from "react";

type ErrEntry = {
  id: number;
  source: string;
  message: string;
  stack?: string;
  at: number;
};

let listeners = new Set<(e: ErrEntry) => void>();
let counter = 0;

function push(source: string, err: unknown) {
  const e: ErrEntry = {
    id: ++counter,
    source,
    message:
      err instanceof Error
        ? err.message
        : typeof err === "string"
          ? err
          : (() => {
              try {
                return JSON.stringify(err);
              } catch {
                return String(err);
              }
            })(),
    stack: err instanceof Error ? err.stack : undefined,
    at: Date.now(),
  };
  listeners.forEach((l) => l(e));
}

export function reportRuntimeError(source: string, err: unknown) {
  push(source, err);
}

export function RuntimeErrorOverlay() {
  const [errors, setErrors] = useState<ErrEntry[]>([]);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const listener = (e: ErrEntry) => {
      setErrors((prev) => [...prev, e].slice(-20));
      setOpen(true);
    };
    listeners.add(listener);

    const onError = (event: ErrorEvent) => {
      push("window.error", event.error ?? event.message);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      push("unhandledrejection", event.reason);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    // Patch console.error to surface warnings that often precede blank screens
    const origErr = console.error;
    console.error = (...args: unknown[]) => {
      try {
        const first = args[0];
        if (first instanceof Error) {
          push("console.error", first);
        } else {
          const msg = args
            .map((a) => (a instanceof Error ? a.stack || a.message : String(a)))
            .join(" ");
          if (/error|failed|invalid|cannot|undefined is not/i.test(msg)) {
            push("console.error", msg);
          }
        }
      } catch {
        /* ignore */
      }
      origErr(...(args as []));
    };

    return () => {
      listeners.delete(listener);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      console.error = origErr;
    };
  }, []);

  if (errors.length === 0) return null;

  return (
    <div
      style={{
        position: "fixed",
        left: 8,
        right: 8,
        bottom: 8,
        zIndex: 2147483647,
        fontFamily:
          "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        fontSize: 12,
        color: "#fff",
        pointerEvents: "auto",
      }}
    >
      <div
        style={{
          background: "rgba(120,20,20,0.96)",
          border: "1px solid #ff5a5a",
          borderRadius: 10,
          boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
          maxHeight: open ? "50vh" : 36,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 10px",
            background: "rgba(0,0,0,0.25)",
            cursor: "pointer",
          }}
          onClick={() => setOpen((o) => !o)}
        >
          <strong style={{ flex: 1 }}>
            ⚠ Runtime errors ({errors.length})
          </strong>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setErrors([]);
            }}
            style={{
              background: "transparent",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.4)",
              borderRadius: 6,
              padding: "2px 8px",
              cursor: "pointer",
            }}
          >
            Clear
          </button>
          <span style={{ opacity: 0.7 }}>{open ? "▾" : "▸"}</span>
        </div>
        {open && (
          <div style={{ overflow: "auto", padding: 8 }}>
            {errors
              .slice()
              .reverse()
              .map((e) => (
                <div
                  key={e.id}
                  style={{
                    background: "rgba(0,0,0,0.35)",
                    borderRadius: 8,
                    padding: 8,
                    marginBottom: 6,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  <div style={{ opacity: 0.75, marginBottom: 4 }}>
                    [{e.source}] {new Date(e.at).toLocaleTimeString()}
                  </div>
                  <div style={{ fontWeight: 600 }}>{e.message}</div>
                  {e.stack && (
                    <details style={{ marginTop: 4, opacity: 0.85 }}>
                      <summary style={{ cursor: "pointer" }}>Stack</summary>
                      <pre
                        style={{
                          margin: "6px 0 0",
                          fontSize: 11,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {e.stack}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

export class RuntimeErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: { componentStack?: string }) {
    push(
      "react",
      Object.assign(error, {
        stack: `${error.stack ?? error.message}\n${info.componentStack ?? ""}`,
      }),
    );
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: 24,
            color: "#fff",
            background: "#0f1420",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <div style={{ maxWidth: 480, textAlign: "center" }}>
            <h1 style={{ fontSize: 20, marginBottom: 8 }}>
              The page crashed
            </h1>
            <p style={{ opacity: 0.7, marginBottom: 16 }}>
              See the red overlay below for details.
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false });
              }}
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.2)",
                background: "transparent",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
