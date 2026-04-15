import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/history/[date] — full detail for a single day (YYYY-MM-DD)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ date: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { date } = await params;
  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(`${date}T23:59:59.999Z`);

  const completions = await prisma.completion.findMany({
    where: {
      completedAt: { gte: start, lte: end },
      ...(session.role === "CHILD" ? { userId: session.userId } : {}),
    },
    include: {
      task: { select: { id: true, title: true, subject: true, points: true } },
      user: { select: { username: true } },
    },
    orderBy: { completedAt: "asc" },
  });

  const bonus = await prisma.dailyBonus.findFirst({
    where: {
      date,
      ...(session.role === "CHILD" ? { userId: session.userId } : {}),
    },
  });

  const totalPoints = completions
    .filter(c => c.reviewStatus === "APPROVED")
    .reduce((sum, c) => sum + c.task.points, 0);

  return NextResponse.json({ date, completions, bonus, totalPoints });
}
