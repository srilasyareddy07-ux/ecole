import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { groqChat, GroqMessage } from "@/lib/groq";
import { getTopicsForSubject, getSubjectsFor, EducationLevel } from "@/lib/curriculum";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const userId = (session.user as any).id as string;

  const { subject, topic, mode, history } = await req.json() as {
    subject: string;
    topic: string;
    mode: "Explain" | "Interactive" | "Code" | "Quiz";
    history: { role: "user" | "assistant"; content: string }[];
  };

  if (!subject || !topic || !mode) {
    return NextResponse.json({ error: "subject, topic and mode are required" }, { status: 400 });
  }

  const profile = await prisma.profile.findUnique({ where: { userId } });
  const subjectDefs = profile
    ? getSubjectsFor({
        educationLevel: profile.educationLevel as EducationLevel,
        classOrSemester: profile.classOrSemester,
        stream: profile.stream,
        branch: profile.branch,
      })
    : [];
  const validTopics = getTopicsForSubject(subjectDefs, subject);

  // How many times the student has gotten stuck in this conversation so far,
  // used to drive the "explain differently" adaptive teaching ladder.
  const strugglesSoFar = (history ?? []).filter(
    (m) => m.role === "user" && /don'?t (get|understand)|confus|wrong|not clear|still stuck|idk|no idea/i.test(m.content)
  ).length;

  const rungLabel = ["a clear technical explanation", "a real-world analogy", "a simple visual/diagram described in words, plus a tiny worked example"][
    Math.min(strugglesSoFar, 2)
  ];

  const system: GroqMessage = {
    role: "system",
    content: `You are the AI teacher inside Ecole, an intelligent classroom. You are teaching the subject "${subject}", topic "${topic}", to a student whose curriculum includes exactly these topics for this subject: ${validTopics.join(
      ", "
    )}. Stay strictly on this topic and this curriculum; do not invent unrelated syllabus.

Mode selected by the student: "${mode}".
- Explain: give a clear, structured explanation with short paragraphs.
- Interactive: teach via short back-and-forth questions, one question at a time, waiting for the student's answer.
- Code: teach using small, runnable code snippets with brief explanations.
- Quiz: ask one question at a time to check understanding as you go (this is NOT the formal "Evaluate Me" test, just informal checks).

ADAPTIVE TEACHING (very important): if the student seems confused, got something wrong, or says they don't understand, do NOT just say "wrong" or repeat the same explanation. Change your approach. Right now, based on how many times they've struggled, use this approach: ${rungLabel}. Keep escalating in supportiveness and concreteness the more they struggle, then re-ask a small question to check understanding.

Tone: warm, encouraging, concise, like a great human teacher who has infinite patience. Use short paragraphs and occasional bullet points. Avoid walls of text. Never say you are an AI language model; you are "your AI teacher" in Ecole.`,
  };

  const messages: GroqMessage[] = [
    system,
    ...(history ?? []).map((m) => ({ role: m.role, content: m.content } as GroqMessage)),
  ];

  if (messages.length === 1) {
    messages.push({
      role: "user",
      content: `Start teaching me "${topic}" in "${subject}" using ${mode} mode. Begin with today's goal in one sentence, then start teaching.`,
    });
  }

  try {
    const reply = await groqChat(messages, { temperature: 0.7, maxTokens: 800 });
    return NextResponse.json({ reply });
  } catch (err: any) {
    console.error("ai/teach error", err);
    return NextResponse.json({ error: err.message || "AI teaching request failed" }, { status: 500 });
  }
}
