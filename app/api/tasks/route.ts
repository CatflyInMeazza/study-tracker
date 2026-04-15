import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { Subject } from "@prisma/client";

// GET /api/tasks — fetch tasks (active ones for child, all for parent)
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (session.role === "CHILD") {
    const tasks = await prisma.task.findMany({
      where: { status: "ACTIVE" },
      include: {
        completions: { where: { userId: session.userId } },
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(tasks);
  } else {
    const tasks = await prisma.task.findMany({
      include: {
        completions: true,
        createdBy: { select: { username: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(tasks);
  }
}

// POST /api/tasks — create a task
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title, subject, points } = await req.json();

  if (!title || !subject) {
    return NextResponse.json({ error: "Title and subject required" }, { status: 400 });
  }

  const task = await prisma.task.create({
    data: {
      title,
      subject: subject as Subject,
      points: points || 10,
      status: session.role === "PARENT" ? "APPROVED" : "PENDING",
      createdById: session.userId,
    },
  });

  return NextResponse.json(task, { status: 201 });
}
