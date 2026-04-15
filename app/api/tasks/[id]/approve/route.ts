import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// PATCH /api/tasks/[id]/approve — parent approves or activates a task
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "PARENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { action } = await req.json(); // "approve" | "activate" | "archive"

  const statusMap: Record<string, "APPROVED" | "ACTIVE" | "ARCHIVED"> = {
    approve: "APPROVED",
    activate: "ACTIVE",
    archive: "ARCHIVED",
  };

  const newStatus = statusMap[action];
  if (!newStatus) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const task = await prisma.task.update({
    where: { id },
    data: { status: newStatus },
  });

  return NextResponse.json(task);
}
