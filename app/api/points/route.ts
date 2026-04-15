import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/points — get total points for the child
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // For parent viewing child stats, get all children's points
  const completions = await prisma.completion.findMany({
    where: session.role === "CHILD"
      ? { userId: session.userId, reviewStatus: "APPROVED" }
      : { reviewStatus: "APPROVED" },
    include: { task: { select: { points: true } } },
  });

  const totalPoints = completions.reduce((sum: number, c: { task: { points: number } }) => sum + c.task.points, 0);

  // Points already used for Switch
  const redemptions = await prisma.switchRedemption.findMany(
    session.role === "CHILD" ? { where: { redeemedBy: session.userId } } : undefined
  );
  const usedPoints = redemptions.reduce((sum: number, r: { pointsUsed: number }) => sum + r.pointsUsed, 0);

  return NextResponse.json({
    totalPoints,
    usedPoints,
    availablePoints: totalPoints - usedPoints,
  });
}
