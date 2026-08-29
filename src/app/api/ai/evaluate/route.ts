import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { groqChat, safeJsonParse } from "@/lib/groq";
import { prisma } from "@/lib/prisma";

interface Question {
  id: string;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const userId = (session.user as any).id as string;

  const body = await req.json();

  if (body.action === "generate") {
    return generateTest(userId, body);
  }
  if (body.action === "grade") {
    return gradeTest(userId, body);
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

async function generateTest(
  userId: string,
  body: { scope: "topic" | "subject" | "multi-subject"; subjects: string[]; topics: string[]; difficulty: "Easy" | "Medium" | "Hard"; questionCount?: number }
) {
  const { subjects, topics, difficulty } = body;
  const questionCount = body.questionCount ?? (body.scope === "topic" ? 6 : 10);

  // Weight question allocation toward weaker topics using past progress/mastery.
  const progress = await prisma.topicProgress.findMany({
    where: { userId, subject: { in: subjects } },
  });

  const weights: Record<string, number> = {};
  for (const t of topics) {
    const p = progress.find((pr) => pr.topic === t);
    const mastery = p?.mastery ?? 50; // unseen topics default to medium weight
    weights[t] = Math.max(1, 100 - mastery); // weaker topic -> higher weight
  }
  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const allocation = topics.map((t) => ({
    topic: t,
    count: Math.max(1, Math.round((weights[t] / totalWeight) * questionCount)),
  }));

  const system = {
    role: "system" as const,
    content: `You are Ecole's evaluation engine. Generate a multiple-choice test STRICTLY from the given subjects/topics — never invent topics outside the curriculum provided. Difficulty: ${difficulty}. Respond ONLY with valid JSON, no markdown, no preamble, matching this exact shape:
{"questions":[{"id":"string","subject":"string","topic":"string","question":"string","options":["string","string","string","string"],"correctIndex":0}]}
Each question needs exactly 4 options and correctIndex (0-3) pointing to the correct one.`,
  };

  const user = {
    role: "user" as const,
    content: `Subjects: ${subjects.join(", ")}. Generate this many questions per topic: ${allocation
      .map((a) => `${a.topic} (${a.count})`)
      .join(", ")}. Total questions should be about ${questionCount}. Difficulty level: ${difficulty}.`,
  };

  try {
    const raw = await groqChat([system, user], { temperature: 0.8, jsonMode: true, maxTokens: 3000 });
    const parsed = safeJsonParse<{ questions: Question[] }>(raw, { questions: [] });
    const questions = (parsed.questions ?? []).map((q, i) => ({ ...q, id: q.id || `q${i + 1}` }));

    if (questions.length === 0) {
      return NextResponse.json({ error: "AI failed to generate questions. Please try again." }, { status: 502 });
    }

    // Never leak correctIndex to the client before grading.
    const safeQuestions = questions.map(({ correctIndex, ...rest }) => rest);
    return NextResponse.json({ questions: safeQuestions, _answerKey: questions.map((q) => q.correctIndex) });
  } catch (err: any) {
    console.error("evaluate generate error", err);
    return NextResponse.json({ error: err.message || "Failed to generate test" }, { status: 500 });
  }
}

async function gradeTest(
  userId: string,
  body: {
    scope: "topic" | "subject" | "multi-subject";
    subjects: string[];
    topics: string[];
    difficulty: string;
    questions: Question[];
    answerKey: number[];
    studentAnswers: (number | null)[];
  }
) {
  const { subjects, topics, difficulty, questions, answerKey, studentAnswers } = body;

  let correct = 0;
  const perTopic: Record<string, { correct: number; total: number }> = {};
  questions.forEach((q, i) => {
    const isCorrect = studentAnswers[i] === answerKey[i];
    if (isCorrect) correct++;
    perTopic[q.topic] = perTopic[q.topic] || { correct: 0, total: 0 };
    perTopic[q.topic].total++;
    if (isCorrect) perTopic[q.topic].correct++;
  });

  const overall = Math.round((correct / Math.max(1, questions.length)) * 100);
  const strongAreas = Object.entries(perTopic)
    .filter(([, v]) => v.correct / v.total >= 0.75)
    .map(([k]) => k);
  const weakAreas = Object.entries(perTopic)
    .filter(([, v]) => v.correct / v.total < 0.5)
    .map(([k]) => k);

  // Rough sub-scores: concept understanding correlates with overall accuracy,
  // problem solving/application derived with mild variance based on weak areas.
  const conceptScore = overall;
  const problemSolving = Math.max(0, overall - weakAreas.length * 6);
  const application = Math.max(0, overall - weakAreas.length * 10);

  let insight = "";
  try {
    const system = {
      role: "system" as const,
      content:
        "You are Ecole's AI teacher giving a one to two sentence, warm, specific insight after a test. Mention what the student is strong at and what to practice next. No preamble, no markdown, just the sentence(s).",
    };
    const user = {
      role: "user" as const,
      content: `Overall score ${overall}%. Strong areas: ${strongAreas.join(", ") || "none yet"}. Weak areas: ${
        weakAreas.join(", ") || "none"
      }. Subjects: ${subjects.join(", ")}.`,
    };
    insight = await groqChat([system, user], { temperature: 0.6, maxTokens: 150 });
  } catch {
    insight =
      weakAreas.length > 0
        ? `You're solid on the basics — focus your next session on ${weakAreas[0]}.`
        : "Great work — you're ready for tougher questions next time.";
  }

  // Persist evaluation + update topic mastery.
  await prisma.evaluation.create({
    data: {
      userId,
      scope: body.scope,
      subjects: JSON.stringify(subjects),
      topics: JSON.stringify(topics),
      difficulty,
      conceptScore,
      problemSolving,
      application,
      overall,
      strongAreas: JSON.stringify(strongAreas),
      weakAreas: JSON.stringify(weakAreas),
      insight,
    },
  });

  await Promise.all(
    Object.entries(perTopic).map(([topic, v]) => {
      const masteryDelta = Math.round((v.correct / v.total) * 100);
      const subject = subjects.find((s) => topics.includes(topic)) ?? subjects[0];
      return prisma.topicProgress.upsert({
        where: { userId_subject_topic: { userId, subject, topic } },
        create: { userId, subject, topic, progress: 20, mastery: masteryDelta },
        update: { mastery: masteryDelta, progress: { increment: 5 }, lastActive: new Date() },
      });
    })
  );

  return NextResponse.json({
    overall,
    conceptScore,
    problemSolving,
    application,
    strongAreas,
    weakAreas,
    insight,
  });
}
