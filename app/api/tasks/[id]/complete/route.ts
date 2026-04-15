import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// POST /api/tasks/[id]/complete — child submits a completion with time + description
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "CHILD") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { startTime, endTime, description } = await req.json();

  if (!startTime || !endTime || !description?.trim()) {
    return NextResponse.json({ error: "Start time, end time and description are required" }, { status: 400 });
  }

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task || task.status !== "ACTIVE") {
    return NextResponse.json({ error: "Task not available" }, { status: 404 });
  }

  // Only one active submission per task — delete any previous DECLINED ones before resubmitting
  await prisma.completion.deleteMany({
    where: { taskId: id, userId: session.userId, reviewStatus: "DECLINED" },
  });

  // Prevent duplicate pending submission
  const existing = await prisma.completion.findFirst({
    where: { taskId: id, userId: session.userId, reviewStatus: { in: ["PENDING_REVIEW", "APPROVED"] } },
  });
  if (existing) {
    return NextResponse.json({ error: "Already submitted" }, { status: 409 });
  }

  const completion = await prisma.completion.create({
    data: { taskId: id, userId: session.userId, startTime, endTime, description },
  });

  return NextResponse.json(completion, { status: 201 });
}

// DELETE /api/tasks/[id]/complete — child withdraws a pending submission
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "CHILD") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  await prisma.completion.deleteMany({
    where: { taskId: id, userId: session.userId, reviewStatus: "PENDING_REVIEW" },
  });

  return NextResponse.json({ ok: true });
}
