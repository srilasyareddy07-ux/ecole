"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { GraduationCap, School as SchoolIcon, Wrench, Sparkles, ChevronLeft } from "lucide-react";
import {
  EDUCATION_LEVELS,
  SCHOOL_CLASSES,
  STREAMS,
  BTECH_BRANCHES,
  BTECH_SEMESTERS,
  EducationLevel,
} from "@/lib/curriculum";

const LEVEL_ICON: Record<EducationLevel, any> = {
  School: SchoolIcon,
  "B.Tech": GraduationCap,
  Diploma: Wrench,
  Other: Sparkles,
};

type Step =
  | "level"
  | "school-class"
  | "school-stream"
  | "btech-branch"
  | "btech-semester"
  | "diploma-detail"
  | "saving";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("level");
  const [level, setLevel] = useState<EducationLevel | null>(null);
  const [schoolClass, setSchoolClass] = useState<string | null>(null);
  const [stream, setStream] = useState<string | null>(null);
  const [branch, setBranch] = useState<string | null>(null);
  const [semester, setSemester] = useState<string | null>(null);
  const [course, setCourse] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  function chooseLevel(l: EducationLevel) {
    setLevel(l);
    if (l === "School") setStep("school-class");
    else if (l === "B.Tech") setStep("btech-branch");
    else setStep("diploma-detail");
  }

  function chooseSchoolClass(c: string) {
    setSchoolClass(c);
    const n = parseInt(c, 10);
    if (n === 11 || n === 12) setStep("school-stream");
    else finish({ educationLevel: "School", classOrSemester: `Class ${c}` });
  }

  function chooseStream(s: string) {
    setStream(s);
    finish({ educationLevel: "School", classOrSemester: `Class ${schoolClass}`, stream: s });
  }

  function chooseBranch(b: string) {
    setBranch(b);
    setStep("btech-semester");
  }

  function chooseSemester(s: string) {
    setSemester(s);
    finish({ educationLevel: "B.Tech", classOrSemester: s, branch });
  }

  async function finish(payload: Record<string, any>) {
    setStep("saving");
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not save your details. Please try again.");
        setStep("level");
        return;
      }
      router.push("/home");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setStep("level");
    }
  }

  function back() {
    if (step === "school-stream") setStep("school-class");
    else if (step === "school-class" || step === "btech-branch" || step === "diploma-detail") setStep("level");
    else if (step === "btech-semester") setStep("btech-branch");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-2xl">
        {step !== "level" && step !== "saving" && (
          <button onClick={back} className="mb-6 flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
            <ChevronLeft size={16} /> Back
          </button>
        )}

        {error && <p className="mb-4 text-center text-sm text-weak">{error}</p>}

        <AnimatePresence mode="wait">
          {step === "level" && (
            <Step key="level" title="What are you learning?">
              <Grid>
                {EDUCATION_LEVELS.map((l) => {
                  const Icon = LEVEL_ICON[l];
                  return (
                    <OptionCard key={l} label={l} icon={<Icon size={26} />} onClick={() => chooseLevel(l)} />
                  );
                })}
              </Grid>
            </Step>
          )}

          {step === "school-class" && (
            <Step key="school-class" title="Choose your class">
              <Grid cols="grid-cols-3 sm:grid-cols-4">
                {SCHOOL_CLASSES.map((c) => (
                  <OptionCard key={c} label={`Class ${c}`} onClick={() => chooseSchoolClass(c)} compact />
                ))}
              </Grid>
            </Step>
          )}

          {step === "school-stream" && (
            <Step key="school-stream" title="Choose your stream">
              <Grid>
                {STREAMS.map((s) => (
                  <OptionCard key={s} label={s} onClick={() => chooseStream(s)} />
                ))}
              </Grid>
            </Step>
          )}

          {step === "btech-branch" && (
            <Step key="btech-branch" title="Select your branch">
              <Grid cols="grid-cols-2 sm:grid-cols-4">
                {BTECH_BRANCHES.map((b) => (
                  <OptionCard key={b} label={b} onClick={() => chooseBranch(b)} compact />
                ))}
              </Grid>
            </Step>
          )}

          {step === "btech-semester" && (
            <Step key="btech-semester" title="Which semester?">
              <Grid cols="grid-cols-2 sm:grid-cols-4">
                {BTECH_SEMESTERS.map((s) => (
                  <OptionCard key={s} label={s} onClick={() => chooseSemester(s)} compact />
                ))}
              </Grid>
            </Step>
          )}

          {step === "diploma-detail" && (
            <Step key="diploma-detail" title={`Tell us a bit about your ${level}`}>
              <div className="mx-auto flex max-w-sm flex-col gap-4">
                <input
                  className="input-base"
                  placeholder={level === "Diploma" ? "e.g. Diploma in Computer Engineering" : "What are you studying?"}
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                />
                <button
                  className="btn-primary w-full"
                  disabled={!course.trim()}
                  onClick={() =>
                    finish({
                      educationLevel: level,
                      classOrSemester: "General",
                      course: course.trim(),
                    })
                  }
                >
                  Continue
                </button>
              </div>
            </Step>
          )}

          {step === "saving" && (
            <Step key="saving" title="Building your classroom…">
              <div className="flex justify-center py-10">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
              </div>
            </Step>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <h1 className="mb-8 text-center text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {children}
    </motion.div>
  );
}

function Grid({ children, cols = "grid-cols-2" }: { children: React.ReactNode; cols?: string }) {
  return <div className={`grid ${cols} gap-4`}>{children}</div>;
}

function OptionCard({
  label,
  icon,
  onClick,
  compact = false,
}: {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button onClick={onClick} className={`select-card flex flex-col items-center gap-3 ${compact ? "p-4" : "p-6"}`}>
      {icon && <span className="text-accent">{icon}</span>}
      <span className="font-medium">{label}</span>
    </button>
  );
}
