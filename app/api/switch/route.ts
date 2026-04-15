import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const POINTS_PER_SESSION = 100;
const MINUTES_PER_SESSION = 15;

/** Returns the start of the current week (Monday 00:00:00 local). */
function getWeekStart(): Date {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon ... 6=Sat
  const diff = day === 0 ? 6 : day - 1;
  const start = new Date(now);
  start.setDate(now.getDate() - diff);
  start.setHours(0, 0, 0, 0);
  return start;
}

async function getWeeklyStats(childUserId: string) {
  const weekStart = getWeekStart();

  const weekCompletions = await prisma.completion.findMany({
    where: { userId: childUserId, reviewStatus: "APPROVED", reviewedAt: { gte: weekStart } },
    include: { task: { select: { points: true } } },
  });
  const weekPoints = weekCompletions.reduce((s, c) => s + c.task.points, 0);
  const weekSwitchEarned = Math.floor(weekPoints / POINTS_PER_SESSION) * MINUTES_PER_SESSION;

  const weekRedemptions = await prisma.switchRedemption.findMany({
    where: { redeemedBy: childUserId, redeemedAt: { gte: weekStart } },
  });
  const weekUsedMinutes = weekRedemptions.reduce((s, r) => s + r.minutesEarned, 0);

  return {
    weekPoints,
    weekSwitchEarned,
    weekUsedMinutes,
    weekAvailableMinutes: Math.max(0, weekSwitchEarned - weekUsedMinutes),
  };
}

// GET /api/switch — weekly switch stats
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let childUserId = session.userId;
  if (session.role === "PARENT") {
    const child = await prisma.user.findFirst({ where: { role: "CHILD" } });
    if (!child) return NextResponse.json({ weekPoints: 0, weekSwitchEarned: 0, weekUsedMinutes: 0, weekAvailableMinutes: 0, history: [] });
    childUserId = child.id;
  }

  const stats = await getWeeklyStats(childUserId);
  const history = await prisma.switchRedemption.findMany({
    where: { redeemedBy: childUserId },
    orderBy: { redeemedAt: "desc" },
    take: 10,
  });

  return NextResponse.json({ ...stats, history });
}

// POST /api/switch — parent records 15-min Switch session (deducts from weekly balance)
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "PARENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { childUserId } = await req.json();

  const stats = await getWeeklyStats(childUserId);
  if (stats.weekAvailableMinutes < MINUTES_PER_SESSION) {
    return NextResponse.json(
      { error: `Only ${stats.weekAvailableMinutes} min available this week` },
      { status: 400 }
    );
  }

  const redemption = await prisma.switchRedemption.create({
    data: { pointsUsed: POINTS_PER_SESSION, minutesEarned: MINUTES_PER_SESSION, redeemedBy: childUserId },
  });

  return NextResponse.json({ redemption, minutesEarned: MINUTES_PER_SESSION });
}
