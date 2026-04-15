import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "PARENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const child = await prisma.user.findFirst({ where: { role: "CHILD" } });
  if (!child) return NextResponse.json({ error: "No child account found" }, { status: 404 });

  return NextResponse.json({ id: child.id, username: child.username });
}
