"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen, Code2, Brain, Target, Send, ArrowLeft, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import AIOrb from "@/components/AIOrb";

type Mode = "Explain" | "Interactive" | "Code" | "Quiz";
interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const MODES: { key: Mode; label: string; icon: any; desc: string }[] = [
  { key: "Explain", label: "Explain", icon: BookOpen, desc: "Clear, structured walkthrough" },
  { key: "Interactive", label: "Interactive", icon: Brain, desc: "Learn through guided Q&A" },
  { key: "Code", label: "Code", icon: Code2, desc: "Learn with runnable examples" },
  { key: "Quiz", label: "Quiz", icon: Target, desc: "Check yourself as you go" },
];

export default function ClassroomPage() {
  const params = useParams();
  const router = useRouter();
  const subject = decodeURIComponent(params.subject as string);
  const topic = decodeURIComponent(params.topic as string);

  const [started, setStarted] = useState(false);
  const [mode, setMode] = useState<Mode | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function beginMode(m: Mode) {
    setMode(m);
    setStarted(true);
    setMessages([]);
    await sendToAI([], m);
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, topic, progressDelta: 15 }),
    }).catch(() => {});
  }

  async function sendToAI(history: ChatMsg[], m: Mode) {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/teach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, topic, mode: m, history }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `Sorry, I ran into an issue: ${data.error ?? "please try again."}` },
        ]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Network error — please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !mode) return;
    const next: ChatMsg[] = [...messages, { role: "user", content: input.trim() }];
    setMessages(next);
    setInput("");
    await sendToAI(next, mode);
  }

  return (
    <AppShell>
      <div className="mx-auto flex max-w-3xl flex-col px-6 py-10 sm:px-10">
        <button
          onClick={() => router.push(`/subjects/${encodeURIComponent(subject)}`)}
          className="mb-6 inline-flex w-fit items-center gap-1 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft size={16} /> {subject}
        </button>

        <p className="text-xs font-semibold uppercase tracking-wide text-accent">{subject}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{topic}</h1>

        {!started ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8">
            <div className="glass-strong rounded-lg2 p-6">
              <div className="flex items-center gap-2 text-sm font-medium text-ink-muted">
                <Target size={16} className="text-accent" /> Today's Goal
              </div>
              <p className="mt-2 text-lg">
                Understand and apply <span className="text-accent">{topic}</span> in {subject}.
              </p>
            </div>

            <p className="mb-4 mt-8 text-sm font-medium text-ink-muted">Choose your learning mode</p>
            <div className="grid grid-cols-2 gap-4">
              {MODES.map(({ key, label, icon: Icon, desc }) => (
                <button
                  key={key}
                  onClick={() => beginMode(key)}
                  className="select-card flex flex-col items-start gap-2 text-left"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                    <Icon size={18} />
                  </span>
                  <span className="font-medium">{label}</span>
                  <span className="text-xs text-ink-muted">{desc}</span>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="mt-8 flex flex-1 flex-col">
            <div className="flex flex-col gap-4">
              {messages.map((m, i) => (
                <ChatBubble key={i} msg={m} />
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-sm text-ink-muted">
                  <AIOrb size={14} />
                  Your AI teacher is thinking…
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="glass sticky bottom-4 mt-6 flex items-center gap-3 rounded-2xl px-4 py-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your answer or question…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-ink-muted"
                disabled={loading}
              />
              <button type="submit" disabled={loading || !input.trim()} className="btn-primary px-4 py-2 text-sm">
                <Send size={16} />
              </button>
            </form>

            <Link
              href={`/evaluate?scope=topic&subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}`}
              className="btn-secondary mt-6 self-center px-6 py-2.5 text-sm"
            >
              <Sparkles size={15} /> Evaluate Me on this topic
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function ChatBubble({ msg }: { msg: ChatMsg }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser ? "bg-accent text-[#08131f]" : "glass text-ink"
        }`}
      >
        {msg.content}
      </div>
    </motion.div>
  );
}
