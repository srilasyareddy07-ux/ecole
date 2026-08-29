"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, BookOpen, Layers, ChevronLeft, CheckCircle2 } from "lucide-react";
import AppShell from "@/components/AppShell";
import AIOrb from "@/components/AIOrb";

interface SubjectSummary {
  name: string;
  topics: string[];
  progress: number;
}
interface Question {
  id: string;
  subject: string;
  topic: string;
  question: string;
  options: string[];
}
interface Results {
  overall: number;
  conceptScore: number;
  problemSolving: number;
  application: number;
  strongAreas: string[];
  weakAreas: string[];
  insight: string;
}

type Step =
  | "scope"
  | "pick-subject"
  | "pick-topic"
  | "pick-topics-single"
  | "pick-subjects-multi"
  | "difficulty"
  | "generating"
  | "test"
  | "grading"
  | "results";

export default function EvaluatePage() {
  return (
    <Suspense fallback={null}>
      <EvaluateInner />
    </Suspense>
  );
}

function EvaluateInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [subjectsData, setSubjectsData] = useState<SubjectSummary[] | null>(null);
  const [step, setStep] = useState<Step>("scope");
  const [scope, setScope] = useState<"topic" | "subject" | "multi-subject" | null>(null);
  const [chosenSubject, setChosenSubject] = useState<string | null>(null);
  const [chosenTopics, setChosenTopics] = useState<string[]>([]);
  const [chosenSubjects, setChosenSubjects] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [questionCount, setQuestionCount] = useState(20);

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [answerKey, setAnswerKey] = useState<number[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/curriculum")
      .then((r) => r.json())
      .then((d) => setSubjectsData(d.subjects ?? []));
  }, []);

  // Deep link from classroom "Evaluate Me on this topic".
  useEffect(() => {
    const s = searchParams.get("subject");
    const t = searchParams.get("topic");
    if (s && t && step === "scope") {
      setScope("topic");
      generateTest({
        scope: "topic",
        subjects: [decodeURIComponent(s)],
        topics: [decodeURIComponent(t)],
        difficulty: "Medium",
        questionCount: 6,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function generateTest(payload: {
    scope: string;
    subjects: string[];
    topics: string[];
    difficulty: string;
    questionCount: number;
  }) {
    setStep("generating");
    setError(null);
    try {
      const res = await fetch("/api/ai/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate", ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not generate a test right now.");
        setStep("scope");
        return;
      }
      setQuestions(data.questions);
      setAnswerKey(data._answerKey);
      setAnswers(new Array(data.questions.length).fill(null));
      setQIndex(0);
      setChosenSubjects(payload.subjects);
      setChosenTopics(payload.topics);
      setDifficulty(payload.difficulty as any);
      setScope(payload.scope as any);
      setStep("test");
    } catch {
      setError("Network error generating the test.");
      setStep("scope");
    }
  }

  function selectAnswer(idx: number) {
    setAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = idx;
      return next;
    });
  }

  async function nextQuestion() {
    if (!questions) return;
    if (qIndex < questions.length - 1) {
      setQIndex(qIndex + 1);
    } else {
      await submitTest();
    }
  }

  async function submitTest() {
    if (!questions) return;
    setStep("grading");
    try {
      const res = await fetch("/api/ai/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grade",
          scope,
          subjects: chosenSubjects,
          topics: chosenTopics,
          difficulty,
          questions,
          answerKey,
          studentAnswers: answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not grade the test.");
        setStep("test");
        return;
      }
      setResults(data);
      setStep("results");
    } catch {
      setError("Network error while grading.");
      setStep("test");
    }
  }

  function resetToScope() {
    setStep("scope");
    setScope(null);
    setChosenSubject(null);
    setChosenTopics([]);
    setChosenSubjects([]);
    setQuestions(null);
    setResults(null);
    router.replace("/evaluate");
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-6 py-10 sm:px-10">
        {!["scope", "generating", "grading", "results"].includes(step) && (
          <button onClick={resetToScope} className="mb-6 flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
            <ChevronLeft size={16} /> Start over
          </button>
        )}
        {error && <p className="mb-4 text-sm text-weak">{error}</p>}

        <AnimatePresence mode="wait">
          {step === "scope" && (
            <Motion key="scope">
              <Title icon={<Brain size={22} />}>Evaluate Me</Title>
              <p className="mb-8 text-sm text-ink-muted">What would you like to evaluate?</p>
              <div className="flex flex-col gap-4">
                <ScopeCard
                  icon={<CheckCircle2 size={20} />}
                  title="Current Topic"
                  desc="Test what you just learned"
                  onClick={() => {
                    setScope("topic");
                    setStep("pick-subject");
                  }}
                />
                <ScopeCard
                  icon={<BookOpen size={20} />}
                  title="Single Subject"
                  desc="Pick one subject and specific topics"
                  onClick={() => {
                    setScope("subject");
                    setStep("pick-subject");
                  }}
                />
                <ScopeCard
                  icon={<Layers size={20} />}
                  title="Multiple Subjects"
                  desc="Mixed test across several subjects"
                  onClick={() => {
                    setScope("multi-subject");
                    setStep("pick-subjects-multi");
                  }}
                />
              </div>
            </Motion>
          )}

          {step === "pick-subject" && subjectsData && (
            <Motion key="pick-subject">
              <Title>Select Subject</Title>
              <div className="grid grid-cols-2 gap-4">
                {subjectsData.map((s) => (
                  <button
                    key={s.name}
                    onClick={() => {
                      setChosenSubject(s.name);
                      if (scope === "topic") setStep("pick-topic");
                      else setStep("pick-topics-single");
                    }}
                    className="select-card"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </Motion>
          )}

          {step === "pick-topic" && chosenSubject && subjectsData && (
            <Motion key="pick-topic">
              <Title>Choose the topic</Title>
              <div className="flex flex-col gap-3">
                {subjectsData
                  .find((s) => s.name === chosenSubject)!
                  .topics.map((t) => (
                    <button
                      key={t}
                      onClick={() =>
                        generateTest({
                          scope: "topic",
                          subjects: [chosenSubject],
                          topics: [t],
                          difficulty: "Medium",
                          questionCount: 6,
                        })
                      }
                      className="select-card text-left"
                    >
                      {t}
                    </button>
                  ))}
              </div>
            </Motion>
          )}

          {step === "pick-topics-single" && chosenSubject && subjectsData && (
            <Motion key="pick-topics-single">
              <Title>{chosenSubject}</Title>
              <p className="mb-4 text-sm text-ink-muted">Choose topics</p>
              <CheckList
                items={subjectsData.find((s) => s.name === chosenSubject)!.topics}
                selected={chosenTopics}
                onToggle={(item) =>
                  setChosenTopics((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]))
                }
              />
              <button
                disabled={chosenTopics.length === 0}
                onClick={() =>
                  generateTest({
                    scope: "subject",
                    subjects: [chosenSubject],
                    topics: chosenTopics,
                    difficulty: "Medium",
                    questionCount: Math.max(8, chosenTopics.length * 3),
                  })
                }
                className="btn-primary mt-6 w-full"
              >
                Generate Test
              </button>
            </Motion>
          )}

          {step === "pick-subjects-multi" && subjectsData && (
            <Motion key="pick-subjects-multi">
              <Title>Select Subjects</Title>
              <CheckList
                items={subjectsData.map((s) => s.name)}
                selected={chosenSubjects}
                onToggle={(item) =>
                  setChosenSubjects((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]))
                }
              />
              <button
                disabled={chosenSubjects.length === 0}
                onClick={() => setStep("difficulty")}
                className="btn-primary mt-6 w-full"
              >
                Continue
              </button>
            </Motion>
          )}

          {step === "difficulty" && subjectsData && (
            <Motion key="difficulty">
              <Title>How difficult should the test be?</Title>
              <div className="mb-8 grid grid-cols-3 gap-3">
                {(["Easy", "Medium", "Hard"] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`select-card py-4 ${difficulty === d ? "select-card-active" : ""}`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="mb-8">
                <label className="mb-2 flex justify-between text-sm text-ink-muted">
                  <span>Questions</span>
                  <span className="text-ink">{questionCount}</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={30}
                  step={5}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </div>
              <button
                onClick={() => {
                  const allTopics = subjectsData
                    .filter((s) => chosenSubjects.includes(s.name))
                    .flatMap((s) => s.topics);
                  generateTest({
                    scope: "multi-subject",
                    subjects: chosenSubjects,
                    topics: allTopics,
                    difficulty,
                    questionCount,
                  });
                }}
                className="btn-primary w-full"
              >
                Start Test
              </button>
            </Motion>
          )}

          {step === "generating" && (
            <Motion key="generating">
              <div className="flex flex-col items-center gap-4 py-16 text-center">
                <AIOrb size={26} />
                <p className="text-ink-muted">Your AI teacher is building your test…</p>
              </div>
            </Motion>
          )}

          {step === "test" && questions && (
            <Motion key="test">
              <p className="mb-2 text-sm text-ink-muted">
                Question {qIndex + 1} of {questions.length}
              </p>
              <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
              <p className="mb-6 text-lg font-medium leading-relaxed">{questions[qIndex].question}</p>
              <div className="flex flex-col gap-3">
                {questions[qIndex].options.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => selectAnswer(i)}
                    className={`select-card text-left ${answers[qIndex] === i ? "select-card-active" : ""}`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <button
                disabled={answers[qIndex] === null}
                onClick={nextQuestion}
                className="btn-primary mt-8 w-full"
              >
                {qIndex === questions.length - 1 ? "Submit" : "Next →"}
              </button>
            </Motion>
          )}

          {step === "grading" && (
            <Motion key="grading">
              <div className="flex flex-col items-center gap-4 py-16 text-center">
                <AIOrb size={26} />
                <p className="text-ink-muted">Grading your answers and finding patterns…</p>
              </div>
            </Motion>
          )}

          {step === "results" && results && (
            <Motion key="results">
              <Title>Your Results</Title>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <ScoreTile label="Overall" value={results.overall} big />
                <ScoreTile label="Concept" value={results.conceptScore} />
                <ScoreTile label="Problem Solving" value={results.problemSolving} />
                <ScoreTile label="Application" value={results.application} />
              </div>

              <div className="glass-strong mt-6 flex items-start gap-3 rounded-lg2 p-5">
                <AIOrb size={14} />
                <p className="text-sm leading-relaxed">{results.insight}</p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <AreaList label="Strong Areas" items={results.strongAreas} color="text-mastered" />
                <AreaList label="Weak Areas" items={results.weakAreas} color="text-weak" />
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {results.weakAreas[0] && chosenSubjects[0] && (
                  <button
                    onClick={() =>
                      router.push(
                        `/classroom/${encodeURIComponent(chosenSubjects[0])}/${encodeURIComponent(results.weakAreas[0])}`
                      )
                    }
                    className="btn-primary flex-1"
                  >
                    Practice Recommended Topic
                  </button>
                )}
                <button onClick={resetToScope} className="btn-secondary flex-1">
                  Evaluate again
                </button>
              </div>
            </Motion>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}

function Motion({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.div>
  );
}

function Title({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <h1 className="mb-6 flex items-center gap-2 text-2xl font-semibold tracking-tight">
      {icon && <span className="text-accent">{icon}</span>}
      {children}
    </h1>
  );
}

function ScopeCard({
  icon,
  title,
  desc,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="card-base card-hover flex items-center gap-4 p-5 text-left">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
        {icon}
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-ink-muted">{desc}</span>
      </span>
    </button>
  );
}

function CheckList({
  items,
  selected,
  onToggle,
}: {
  items: string[];
  selected: string[];
  onToggle: (item: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => {
        const active = selected.includes(item);
        return (
          <button
            key={item}
            onClick={() => onToggle(item)}
            className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition-all ${
              active ? "border-accent/50 bg-accent/[0.08] text-ink" : "border-white/10 bg-white/[0.02] text-ink-muted"
            }`}
          >
            {item}
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                active ? "border-accent bg-accent text-[#08131f]" : "border-white/20"
              }`}
            >
              {active && <CheckCircle2 size={14} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ScoreTile({ label, value, big = false }: { label: string; value: number; big?: boolean }) {
  const color = value >= 75 ? "text-mastered" : value >= 50 ? "text-attention" : "text-weak";
  return (
    <div className="card-base flex flex-col items-center justify-center gap-1 p-5">
      <span className={`font-semibold ${color} ${big ? "text-3xl" : "text-2xl"}`}>{value}%</span>
      <span className="text-center text-xs text-ink-muted">{label}</span>
    </div>
  );
}

function AreaList({ label, items, color }: { label: string; items: string[]; color: string }) {
  return (
    <div className="card-base p-5">
      <p className="mb-3 text-sm font-semibold text-ink-muted">{label}</p>
      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">None yet</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {items.map((i) => (
            <li key={i} className={`text-sm ${color}`}>
              • {i}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
