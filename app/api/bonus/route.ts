import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const BOARD_GAME_MINUTES = 30;
const TASKS_PER_MILESTONE = 50;

const today = () => new Date().toISOString().slice(0, 10);

async function getBonusStatus(userId: string) {
  const [totalApproved, claimedCount] = await Promise.all([
    prisma.completion.count({ where: { userId, reviewStatus: "APPROVED" } }),
    prisma.dailyBonus.count({ where: { userId } }),
  ]);
  const nextMilestone = claimedCount + 1;
  const tasksNeeded = nextMilestone * TASKS_PER_MILESTONE;
  const earned = totalApproved >= tasksNeeded;
  return { earned, alreadyClaimed: false, minutesEarned: BOARD_GAME_MINUTES, totalApproved, nextMilestone, claimedCount, tasksNeeded };
}

// GET /api/bonus — check milestone bonus status
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let userId = session.userId;
  if (session.role === "PARENT") {
    const child = await prisma.user.findFirst({ where: { role: "CHILD" } });
    if (!child) return NextResponse.json({ earned: false, alreadyClaimed: false, minutesEarned: BOARD_GAME_MINUTES, totalApproved: 0, nextMilestone: 1, claimedCount: 0, tasksNeeded: TASKS_PER_MILESTONE });
    userId = child.id;
  }

  return NextResponse.json(await getBonusStatus(userId));
}

// POST /api/bonus — child claims board game milestone
export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "CHILD") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = await getBonusStatus(session.userId);
  if (!status.earned) {
    return NextResponse.json(
      { error: `Need ${status.tasksNeeded} approved tasks (have ${status.totalApproved})` },
      { status: 400 }
    );
  }

  const bonus = await prisma.dailyBonus.create({
    data: { userId: session.userId, date: today(), milestone: status.nextMilestone, minutesEarned: BOARD_GAME_MINUTES },
  });

  return NextResponse.json(bonus);
}
