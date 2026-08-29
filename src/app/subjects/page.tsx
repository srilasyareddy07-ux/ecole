"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, BookOpen } from "lucide-react";
import AppShell from "@/components/AppShell";

interface SubjectSummary {
  name: string;
  topics: string[];
  progress: number;
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectSummary[] | null>(null);

  useEffect(() => {
    fetch("/api/curriculum")
      .then((res) => res.json())
      .then((data) => setSubjects(data.subjects ?? []));
  }, []);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your Subjects</h1>
        <p className="mt-1 text-sm text-ink-muted">Pick a subject to see its topics and jump into the classroom.</p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects?.map((s) => (
            <Link key={s.name} href={`/subjects/${encodeURIComponent(s.name)}`} className="card-base card-hover p-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <BookOpen size={18} />
                </span>
                <ChevronRight size={16} className="text-ink-muted" />
              </div>
              <p className="font-medium">{s.name}</p>
              <p className="mt-1 text-xs text-ink-muted">{s.topics.length} topics</p>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-accent" style={{ width: `${s.progress}%` }} />
              </div>
            </Link>
          ))}
          {subjects && subjects.length === 0 && (
            <p className="text-sm text-ink-muted">No subjects found. Try completing onboarding again.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
