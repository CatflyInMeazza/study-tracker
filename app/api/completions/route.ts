import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET /api/completions — parent fetches all pending completions for review
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "PARENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const completions = await prisma.completion.findMany({
    where: { reviewStatus: "PENDING_REVIEW" },
    include: {
      task: { select: { title: true, subject: true, points: true } },
      user: { select: { username: true } },
    },
    orderBy: { completedAt: "asc" },
  });

  return NextResponse.json(completions);
}
