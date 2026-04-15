import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const parentHash = await bcrypt.hash("parent123", 10);
  const parent = await prisma.user.upsert({
    where: { username: "parent" },
    update: {},
    create: { username: "parent", passwordHash: parentHash, role: "PARENT" },
  });

  const childHash = await bcrypt.hash("child123", 10);
  await prisma.user.upsert({
    where: { username: "child" },
    update: {},
    create: { username: "child", passwordHash: childHash, role: "CHILD" },
  });

  // Priority order: English → Flute → Health → Math → Chinese
  const defaultTasks = [
    // English (subject order first, then: Debating, Writing, Reading Explorer, General Reading, Wordly Wise)
    { title: "Debating Book",           subject: "ENGLISH", points: 15 },
    { title: "Great Writing",           subject: "ENGLISH", points: 15 },
    { title: "Reading Explorer",        subject: "ENGLISH", points: 10 },
    { title: "General Reading (30min)", subject: "ENGLISH", points: 10 },
    { title: "Wordly Wise",             subject: "ENGLISH", points: 10 },
    // Flute
    { title: "Practice Flute (20min)",  subject: "FLUTE",   points: 10 },
    // Health
    { title: "Rope Jump (500 jumps)",   subject: "HEALTH",  points: 10 },
    // Math
    { title: "Carleton University Math",subject: "MATH",    points: 10 },
    { title: "Grade 6 Math",            subject: "MATH",    points: 10 },
    // Chinese
    { title: "Chinese Homework",        subject: "CHINESE", points: 10 },
    { title: "100 Words",               subject: "CHINESE", points: 10 },
  ] as const;

  for (const task of defaultTasks) {
    await prisma.task.create({
      data: { ...task, status: "ACTIVE", createdById: parent.id },
    });
  }

  console.log("✅ Seed complete!");
  console.log("   Parent login: username=parent  password=parent123");
  console.log("   Child login:  username=child   password=child123");
}

main().catch(console.error).finally(() => prisma.$disconnect());
