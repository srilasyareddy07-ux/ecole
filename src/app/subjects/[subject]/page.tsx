"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, ArrowLeft } from "lucide-react";
import AppShell from "@/components/AppShell";

export default function SubjectTopicsPage() {
  const params = useParams();
  const subject = decodeURIComponent(params.subject as string);
  const [topics, setTopics] = useState<string[] | null>(null);

  useEffect(() => {
    fetch(`/api/curriculum?subject=${encodeURIComponent(subject)}`)
      .then((res) => res.json())
      .then((data) => setTopics(data.topics ?? []));
  }, [subject]);

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-6 py-10 sm:px-10">
        <Link href="/subjects" className="mb-6 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
          <ArrowLeft size={16} /> All subjects
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{subject}</h1>
        <p className="mt-1 text-sm text-ink-muted">Choose a topic to enter the AI classroom.</p>

        <div className="mt-8 flex flex-col gap-3">
          {topics?.map((t) => (
            <Link
              key={t}
              href={`/classroom/${encodeURIComponent(subject)}/${encodeURIComponent(t)}`}
              className="card-base card-hover flex items-center justify-between px-6 py-4"
            >
              <span className="font-medium">{t}</span>
              <ChevronRight size={18} className="text-ink-muted" />
            </Link>
          ))}
          {!topics && <div className="h-16 animate-pulse rounded-card bg-white/[0.04]" />}
        </div>
      </div>
    </AppShell>
  );
}
