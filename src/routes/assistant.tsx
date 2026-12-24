import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, ArrowLeft, Mic, Navigation2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useServerFn } from "@tanstack/react-start";
import { askAssistant } from "@/lib/assistant.functions";
import { BottomNav } from "@/components/BottomNav";
import { findBuilding } from "@/lib/campus-data";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [{ title: "AI Assistant · Campus Navigator" }] }),
  component: AssistantPage,
});

interface Msg { role: "user" | "assistant"; content: string; nav?: string | null }

function AssistantPage() {
  const navigate = useNavigate();
  const ask = useServerFn(askAssistant);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm your campus assistant. Ask me things like *“Take me to CSE”*, *“Where is the library?”* or *“Find the nearest washroom”*.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: 99999, behavior: "smooth" });
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await ask({
        data: {
          messages: next.map((m) => ({ role: m.role, content: m.content })),
        },
      });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.reply, nav: res.navigateTo },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I couldn't reach the assistant just now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const startVoice = () => {
    // @ts-expect-error vendor prefix
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = "en-IN";
    rec.onresult = (e: any) => setInput(e.results[0][0].transcript);
    rec.start();
  };

  const suggestions = [
    "Take me to CSE department",
    "Where is the library?",
    "Find nearest washroom",
    "Navigate to Principal's office",
  ];

  return (
    <div className="fixed inset-0 flex flex-col bg-background pb-28">
      {/* Header */}
      <div className="glass mx-3 mt-3 flex items-center gap-2 rounded-2xl px-3 py-2">
        <button onClick={() => navigate({ to: "/home" })} className="rounded-full p-2" aria-label="Back">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="brand-gradient flex h-8 w-8 items-center justify-center rounded-full text-brand-foreground">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <div className="text-sm font-semibold">Campus Assistant</div>
          <div className="text-[10px] text-muted-foreground">Powered by AI</div>
        </div>
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mx-auto max-w-2xl space-y-3">
          {messages.map((m, i) => (
            <div
              key={i}
              className={
                "flex " + (m.role === "user" ? "justify-end" : "justify-start")
              }
            >
              <div
                className={
                  "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed " +
                  (m.role === "user"
                    ? "brand-gradient text-brand-foreground"
                    : "glass")
                }
              >
                <div className="prose prose-invert prose-sm max-w-none [&>p]:my-1">
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                </div>
                {m.nav && findBuilding(m.nav) && (
                  <button
                    onClick={() =>
                      navigate({ to: "/map", search: { to: m.nav! } })
                    }
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"
                  >
                    <Navigation2 className="h-3 w-3" />
                    Navigate to {findBuilding(m.nav)!.name}
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="glass flex items-center gap-1.5 rounded-2xl px-4 py-3">
                <Dot /> <Dot delay={0.15} /> <Dot delay={0.3} />
              </div>
            </div>
          )}

          {messages.length <= 1 && (
            <div className="pt-2">
              <div className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">
                Try
              </div>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setInput(s);
                      inputRef.current?.focus();
                    }}
                    className="glass rounded-full px-3 py-1.5 text-xs"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="px-3 pb-3">
        <div className="glass mx-auto flex max-w-2xl items-center gap-2 rounded-2xl px-2 py-1.5">
          <button onClick={startVoice} className="rounded-full p-2" aria-label="Voice">
            <Mic className="h-4 w-4" />
          </button>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Ask about anywhere on campus…"
            className="flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            disabled={!input.trim() || loading}
            onClick={send}
            className="brand-gradient flex h-9 w-9 items-center justify-center rounded-full text-brand-foreground disabled:opacity-40"
            aria-label="Send"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}

function Dot({ delay = 0 }: { delay?: number }) {
  return (
    <span
      className="inline-block h-1.5 w-1.5 rounded-full bg-muted-foreground"
      style={{
        animation: "pulse 1.2s ease-in-out infinite",
        animationDelay: `${delay}s`,
      }}
    />
  );
}
