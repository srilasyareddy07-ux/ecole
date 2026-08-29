import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const userId = (session.user as any).id as string;

  const progress = await prisma.topicProgress.findMany({
    where: { userId },
    orderBy: { lastActive: "desc" },
  });
  return NextResponse.json({ progress });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const userId = (session.user as any).id as string;

  const { subject, topic, progressDelta, mastery } = await req.json();
  if (!subject || !topic) {
    return NextResponse.json({ error: "subject and topic are required" }, { status: 400 });
  }

  const existing = await prisma.topicProgress.findUnique({
    where: { userId_subject_topic: { userId, subject, topic } },
  });

  const newProgress = Math.min(100, Math.max(0, (existing?.progress ?? 0) + (progressDelta ?? 10)));

  const updated = await prisma.topicProgress.upsert({
    where: { userId_subject_topic: { userId, subject, topic } },
    create: {
      userId,
      subject,
      topic,
      progress: progressDelta ?? 10,
      mastery: mastery ?? 0,
    },
    update: {
      progress: newProgress,
      mastery: mastery ?? existing?.mastery ?? 0,
      lastActive: new Date(),
    },
  });

  return NextResponse.json({ progress: updated });
}
