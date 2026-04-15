import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// PATCH /api/completions/[id]/review — parent approves or declines a completion
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "PARENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { action, reviewNote } = await req.json(); // action: "approve" | "decline"

  if (!["approve", "decline"].includes(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const completion = await prisma.completion.update({
    where: { id },
    data: {
      reviewStatus: action === "approve" ? "APPROVED" : "DECLINED",
      reviewNote: reviewNote || null,
      reviewedAt: new Date(),
    },
  });

  return NextResponse.json(completion);
}
