"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, ChevronRight, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import AIOrb from "@/components/AIOrb";

interface SubjectSummary {
  name: string;
  topics: string[];
  progress: number;
}

export default function HomePage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [subjects, setSubjects] = useState<SubjectSummary[] | null>(null);
  const [query, setQuery] = useState("");
  const [notOnboarded, setNotOnboarded] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/curriculum")
      .then(async (res) => {
        if (res.status === 404) {
          setNotOnboarded(true);
          return null;
        }
        return res.json();
      })
      .then((data) => data && setSubjects(data.subjects))
      .catch(() => setSubjects([]));
  }, [status]);

  useEffect(() => {
    if (notOnboarded) router.push("/onboarding");
  }, [notOnboarded, router]);

  function goSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || !subjects) return;
    // Naive match: find a subject/topic that appears in the query, else default to the first subject.
    const lower = query.toLowerCase();
    let target = subjects.find((s) => lower.includes(s.name.toLowerCase()));
    let topic = target?.topics.find((t) => lower.includes(t.toLowerCase()));
    if (!target) target = subjects[0];
    if (!topic) topic = target?.topics[0];
    if (target && topic) {
      router.push(`/classroom/${encodeURIComponent(target.name)}/${encodeURIComponent(topic)}`);
    }
  }

  const continueCard = subjects
    ?.flatMap((s) => s.topics.slice(0, 1).map((t) => ({ subject: s.name, topic: t, progress: s.progress })))
    .find((c) => c.progress > 0 && c.progress < 100);

  const recTopic = subjects?.[0]?.topics?.[Math.min(4, (subjects?.[0]?.topics.length ?? 1) - 1)];

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          Good {timeOfDay()}, {session?.user?.name?.split(" ")[0] ?? "there"} 👋
        </motion.h1>

        <motion.form
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={goSearch}
          className="mt-8"
        >
          <p className="mb-3 text-sm font-medium text-ink-muted">What do you want to learn today?</p>
          <div className="glass flex items-center gap-3 rounded-2xl px-5 py-4">
            <Search size={20} className="shrink-0 text-ink-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Ask anything… "Teach me Java inheritance"'
              className="w-full bg-transparent text-base outline-none placeholder:text-ink-muted"
            />
            <button type="submit" className="btn-primary hidden shrink-0 px-4 py-2 text-sm sm:inline-flex">
              Start
            </button>
          </div>
        </motion.form>

        {continueCard && (
          <Section title="Continue Learning" delay={0.15}>
            <Link
              href={`/classroom/${encodeURIComponent(continueCard.subject)}/${encodeURIComponent(continueCard.topic)}`}
              className="card-base card-hover block max-w-sm p-6"
            >
              <p className="text-sm text-ink-muted">{continueCard.subject}</p>
              <p className="mt-1 text-lg font-semibold">{continueCard.topic}</p>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-accent" style={{ width: `${continueCard.progress}%` }} />
              </div>
              <p className="mt-2 text-xs text-ink-muted">{continueCard.progress}% complete</p>
              <span className="btn-primary mt-5 inline-flex px-4 py-2 text-sm">Continue</span>
            </Link>
          </Section>
        )}

        <Section title="Your Subjects" delay={0.2}>
          {!subjects ? (
            <SkeletonGrid />
          ) : subjects.length === 0 ? (
            <p className="text-sm text-ink-muted">No subjects yet — complete onboarding first.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {subjects.map((s) => (
                <Link
                  key={s.name}
                  href={`/subjects/${encodeURIComponent(s.name)}`}
                  className="card-base card-hover flex flex-col gap-3 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{s.name}</span>
                    <ChevronRight size={16} className="text-ink-muted" />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${s.progress}%` }} />
                  </div>
                  <span className="text-xs text-ink-muted">{s.topics.length} topics</span>
                </Link>
              ))}
            </div>
          )}
        </Section>

        {recTopic && subjects?.[0] && (
          <Section title="AI Recommendation" delay={0.3}>
            <div className="glass-strong flex flex-col gap-4 rounded-lg2 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AIOrb size={16} />
                <div>
                  <p className="text-sm text-ink-muted">Based on your recent activity</p>
                  <p className="mt-1 font-medium">
                    Let's strengthen <span className="text-accent">{recTopic}</span> in {subjects[0].name}.
                  </p>
                </div>
              </div>
              <Link
                href={`/classroom/${encodeURIComponent(subjects[0].name)}/${encodeURIComponent(recTopic)}`}
                className="btn-primary shrink-0 px-5 py-2.5 text-sm"
              >
                <Sparkles size={16} /> Start
              </Link>
            </div>
          </Section>
        )}
      </div>
    </AppShell>
  );
}

function Section({ title, delay, children }: { title: string; delay: number; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="mt-10"
    >
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-muted">{title}</h2>
      {children}
    </motion.section>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-card bg-white/[0.04]" />
      ))}
    </div>
  );
}

function timeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
