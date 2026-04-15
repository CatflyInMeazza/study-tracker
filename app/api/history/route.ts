import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/history?month=2026-04
// Returns daily summaries for a given month
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month") || new Date().toISOString().slice(0, 7); // YYYY-MM

  const [year, mon] = month.split("-").map(Number);
  const start = new Date(year, mon - 1, 1);
  const end = new Date(year, mon, 1);

  // Fetch all completions in this month
  const completions = await prisma.completion.findMany({
    where: {
      completedAt: { gte: start, lt: end },
      ...(session.role === "CHILD" ? { userId: session.userId } : {}),
    },
    include: {
      task: { select: { points: true } },
    },
  });

  // Fetch all active tasks count (for "total" reference)
  const activeTasks = await prisma.task.findMany({ where: { status: "ACTIVE" } });
  const totalTasks = activeTasks.length;

  // Fetch bonuses in this month
  const bonuses = await prisma.dailyBonus.findMany({
    where: {
      earnedAt: { gte: start, lt: end },
      ...(session.role === "CHILD" ? { userId: session.userId } : {}),
    },
  });

  // Group by date
  const byDate: Record<string, { approved: number; pending: number; declined: number; points: number }> = {};

  for (const c of completions) {
    const date = c.completedAt.toISOString().slice(0, 10);
    if (!byDate[date]) byDate[date] = { approved: 0, pending: 0, declined: 0, points: 0 };
    if (c.reviewStatus === "APPROVED") {
      byDate[date].approved++;
      byDate[date].points += c.task.points;
    } else if (c.reviewStatus === "PENDING_REVIEW") {
      byDate[date].pending++;
    } else {
      byDate[date].declined++;
    }
  }

  const bonusByDate = new Set(bonuses.map(b => b.date));

  // Build array of days in the month
  const daysInMonth = new Date(year, mon, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = i + 1;
    const date = `${month}-${String(d).padStart(2, "0")}`;
    const data = byDate[date];
    return {
      date,
      approved: data?.approved ?? 0,
      pending: data?.pending ?? 0,
      declined: data?.declined ?? 0,
      points: data?.points ?? 0,
      totalTasks,
      bonusClaimed: bonusByDate.has(date),
    };
  });

  return NextResponse.json({ month, days });
}
