import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSubjectsFor, getTopicsForSubject, EducationLevel } from "@/lib/curriculum";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const userId = (session.user as any).id as string;

  const profile = await prisma.profile.findUnique({ where: { userId } });
  if (!profile) {
    return NextResponse.json({ error: "No profile found. Please complete onboarding." }, { status: 404 });
  }

  const subjectDefs = getSubjectsFor({
    educationLevel: profile.educationLevel as EducationLevel,
    classOrSemester: profile.classOrSemester,
    stream: profile.stream,
    branch: profile.branch,
  });

  const { searchParams } = new URL(req.url);
  const subject = searchParams.get("subject");

  if (subject) {
    return NextResponse.json({ subject, topics: getTopicsForSubject(subjectDefs, subject) });
  }

  const progress = await prisma.topicProgress.findMany({ where: { userId } });

  const subjects = subjectDefs.map((s) => {
    const subjProgress = progress.filter((p) => p.subject === s.name);
    const avg =
      subjProgress.length > 0
        ? Math.round(subjProgress.reduce((sum, p) => sum + p.progress, 0) / subjProgress.length)
        : 0;
    return { name: s.name, topics: s.topics, progress: avg };
  });

  return NextResponse.json({ profile, subjects });
}
