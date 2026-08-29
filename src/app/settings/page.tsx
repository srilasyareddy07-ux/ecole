"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import AppShell from "@/components/AppShell";
import { Settings as SettingsIcon, LogOut, Check } from "lucide-react";
import {
  EDUCATION_LEVELS,
  SCHOOL_CLASSES,
  STREAMS,
  BTECH_BRANCHES,
  BTECH_SEMESTERS,
  EducationLevel,
} from "@/lib/curriculum";

interface Profile {
  educationLevel: EducationLevel;
  classOrSemester: string;
  stream?: string | null;
  branch?: string | null;
  course?: string | null;
}

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    fetch("/api/curriculum")
      .then((r) => r.json())
      .then((d) => d.profile && setProfile(d.profile));
  }, []);

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-6 py-10 sm:px-10">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          <SettingsIcon size={22} className="text-accent" /> Settings
        </h1>

        <ProfileSection
          name={session?.user?.name ?? ""}
          email={session?.user?.email ?? ""}
          onSaved={(name, email) => update({ ...session, user: { ...session?.user, name, email } })}
        />

        <PasswordSection />

        {profile && <AcademicSection profile={profile} onSaved={setProfile} />}

        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="btn-secondary mt-8 w-full text-weak hover:border-weak/40"
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </AppShell>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card-base mt-8 flex flex-col gap-4 p-6">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{title}</h2>
      {children}
    </div>
  );
}

function StatusLine({ error, success }: { error: string | null; success: boolean }) {
  if (error) return <p className="text-sm text-weak">{error}</p>;
  if (success)
    return (
      <p className="flex items-center gap-1 text-sm text-mastered">
        <Check size={14} /> Saved
      </p>
    );
  return null;
}

function ProfileSection({
  name: initialName,
  email: initialEmail,
  onSaved,
}: {
  name: string;
  email: string;
  onSaved: (name: string, email: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setName(initialName);
    setEmail(initialEmail);
  }, [initialName, initialEmail]);

  async function save() {
    setLoading(true);
    setError(null);
    setSuccess(false);
    const res = await fetch("/api/settings/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not save changes");
      return;
    }
    setSuccess(true);
    onSaved(data.name, data.email);
  }

  return (
    <Card title="Profile">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-ink-muted">Full name</label>
        <input className="input-base" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium text-ink-muted">Email</label>
        <input
          type="email"
          className="input-base"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <StatusLine error={error} success={success} />
      <button onClick={save} disabled={loading} className="btn-primary self-start px-5 py-2 text-sm">
        {loading ? "Saving…" : "Save changes"}
      </button>
    </Card>
  );
}

function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function save() {
    setError(null);
    setSuccess(false);
    if (next !== confirm) {
      setError("New passwords don't match");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/settings/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: current, newPassword: next }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not change password");
      return;
    }
    setSuccess(true);
    setCurrent("");
    setNext("");
    setConfirm("");
  }

  return (
    <Card title="Password">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-ink-muted">Current password</label>
        <input type="password" className="input-base" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium text-ink-muted">New password</label>
        <input type="password" className="input-base" value={next} onChange={(e) => setNext(e.target.value)} minLength={6} />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium text-ink-muted">Confirm new password</label>
        <input type="password" className="input-base" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={6} />
      </div>
      <StatusLine error={error} success={success} />
      <button
        onClick={save}
        disabled={loading || !current || !next}
        className="btn-primary self-start px-5 py-2 text-sm"
      >
        {loading ? "Saving…" : "Change password"}
      </button>
    </Card>
  );
}

function AcademicSection({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const [level, setLevel] = useState<EducationLevel>(profile.educationLevel);
  const [schoolClass, setSchoolClass] = useState(profile.classOrSemester.replace("Class ", ""));
  const [stream, setStream] = useState(profile.stream ?? STREAMS[0]);
  const [branch, setBranch] = useState(profile.branch ?? BTECH_BRANCHES[0]);
  const [semester, setSemester] = useState(
    profile.classOrSemester.startsWith("Semester") ? profile.classOrSemester : BTECH_SEMESTERS[0]
  );
  const [course, setCourse] = useState(profile.course ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const classNum = parseInt(schoolClass, 10);
  const showStream = level === "School" && (classNum === 11 || classNum === 12);

  async function save() {
    setLoading(true);
    setError(null);
    setSuccess(false);

    let payload: Record<string, any> = { educationLevel: level };
    if (level === "School") {
      payload.classOrSemester = `Class ${schoolClass}`;
      if (showStream) payload.stream = stream;
    } else if (level === "B.Tech") {
      payload.classOrSemester = semester;
      payload.branch = branch;
    } else {
      payload.classOrSemester = "General";
      payload.course = course;
    }

    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not save your academic details");
      return;
    }
    setSuccess(true);
    onSaved({
      educationLevel: level,
      classOrSemester: payload.classOrSemester,
      stream: payload.stream,
      branch: payload.branch,
      course: payload.course,
    });
  }

  return (
    <Card title="Academic details">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-ink-muted">Education level</label>
        <select className="input-base" value={level} onChange={(e) => setLevel(e.target.value as EducationLevel)}>
          {EDUCATION_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {level === "School" && (
        <>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">Class</label>
            <select className="input-base" value={schoolClass} onChange={(e) => setSchoolClass(e.target.value)}>
              {SCHOOL_CLASSES.map((c) => (
                <option key={c} value={c}>
                  Class {c}
                </option>
              ))}
            </select>
          </div>
          {showStream && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">Stream</label>
              <select className="input-base" value={stream ?? ""} onChange={(e) => setStream(e.target.value)}>
                {STREAMS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}

      {level === "B.Tech" && (
        <>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">Branch</label>
            <select className="input-base" value={branch ?? ""} onChange={(e) => setBranch(e.target.value)}>
              {BTECH_BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">Semester</label>
            <select className="input-base" value={semester} onChange={(e) => setSemester(e.target.value)}>
              {BTECH_SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      {(level === "Diploma" || level === "Other") && (
        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-muted">
            {level === "Diploma" ? "Diploma course" : "What are you studying?"}
          </label>
          <input className="input-base" value={course} onChange={(e) => setCourse(e.target.value)} />
        </div>
      )}

      <p className="text-xs text-ink-muted">Changing this updates your subject list on the Home and Subjects pages.</p>
      <StatusLine error={error} success={success} />
      <button onClick={save} disabled={loading} className="btn-primary self-start px-5 py-2 text-sm">
        {loading ? "Saving…" : "Save academic details"}
      </button>
    </Card>
  );
}