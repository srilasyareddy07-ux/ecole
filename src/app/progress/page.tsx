"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { TrendingUp } from "lucide-react";

interface ProgressRow {
  id: string;
  subject: string;
  topic: string;
  progress: number;
  mastery: number;
}

export default function ProgressPage() {
  const [rows, setRows] = useState<ProgressRow[] | null>(null);

  useEffect(() => {
    fetch("/api/progress")
      .then((r) => r.json())
      .then((d) => setRows(d.progress ?? []));
  }, []);

  const bySubject = (rows ?? []).reduce<Record<string, ProgressRow[]>>((acc, r) => {
    acc[r.subject] = acc[r.subject] || [];
    acc[r.subject].push(r);
    return acc;
  }, {});

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-6 py-10 sm:px-10">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          <TrendingUp size={24} className="text-accent" /> My Progress
        </h1>
        <p className="mt-1 text-sm text-ink-muted">Your mastery across every topic you've studied or been evaluated on.</p>

        <div className="mt-8 flex flex-col gap-8">
          {Object.keys(bySubject).length === 0 && rows && (
            <p className="text-sm text-ink-muted">
              No progress yet — head to a subject and start learning to build your progress history.
            </p>
          )}
          {Object.entries(bySubject).map(([subject, topics]) => (
            <div key={subject}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-muted">{subject}</h2>
              <div className="flex flex-col gap-3">
                {topics.map((t) => (
                  <div key={t.id} className="card-base flex items-center justify-between gap-4 p-4">
                    <span className="text-sm font-medium">{t.topic}</span>
                    <div className="flex items-center gap-4">
                      <Bar label="Progress" value={t.progress} />
                      <Bar label="Mastery" value={t.mastery} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  const color = value >= 75 ? "bg-mastered" : value >= 40 ? "bg-attention" : "bg-weak";
  return (
    <div className="w-28">
      <div className="mb-1 flex justify-between text-[10px] text-ink-muted">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
