import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSubjectsFor, EducationLevel } from "@/lib/curriculum";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const userId = (session.user as any).id as string;

  const body = await req.json();
  const { educationLevel, classOrSemester, stream, branch, course } = body as {
    educationLevel: EducationLevel;
    classOrSemester: string;
    stream?: string;
    branch?: string;
    course?: string;
  };

  if (!educationLevel || !classOrSemester) {
    return NextResponse.json({ error: "Missing onboarding fields" }, { status: 400 });
  }

  await prisma.profile.upsert({
    where: { userId },
    create: {
      userId,
      educationLevel,
      classOrSemester,
      stream: stream ?? null,
      branch: branch ?? null,
      course: course ?? null,
      onboarded: true,
    },
    update: {
      educationLevel,
      classOrSemester,
      stream: stream ?? null,
      branch: branch ?? null,
      course: course ?? null,
      onboarded: true,
    },
  });

  const subjects = getSubjectsFor({ educationLevel, classOrSemester, stream, branch });

  await Promise.all(
    subjects.map((s) =>
      prisma.userSubject.upsert({
        where: { userId_subject: { userId, subject: s.name } },
        create: { userId, subject: s.name },
        update: {},
      })
    )
  );

  return NextResponse.json({ ok: true, subjects: subjects.map((s) => s.name) });
}
