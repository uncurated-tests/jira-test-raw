import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await hash("password123", 12);

  const alice = await prisma.user.upsert({
    where: { email: "alice@example.com" },
    update: {},
    create: { name: "Alice Johnson", email: "alice@example.com", passwordHash: password },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@example.com" },
    update: {},
    create: { name: "Bob Smith", email: "bob@example.com", passwordHash: password },
  });

  const project = await prisma.project.create({
    data: {
      name: "Demo Project",
      description: "A sample project to explore MiniJira features",
      ownerId: alice.id,
      members: {
        create: [
          { userId: alice.id, role: "ADMIN" },
          { userId: bob.id, role: "MEMBER" },
        ],
      },
      tags: {
        create: [
          { name: "bug", color: "#ef4444" },
          { name: "feature", color: "#3b82f6" },
          { name: "urgent", color: "#f59e0b" },
        ],
      },
    },
    include: { tags: true },
  });

  const bugTag = project.tags.find((t) => t.name === "bug")!;
  const featureTag = project.tags.find((t) => t.name === "feature")!;

  const tasks = [
    { title: "Set up CI/CD pipeline", status: "DONE" as const, assigneeId: alice.id, tags: [featureTag.id] },
    { title: "Fix login redirect bug", status: "REVIEW" as const, assigneeId: bob.id, tags: [bugTag.id] },
    { title: "Add dark mode support", status: "IN_PROGRESS" as const, assigneeId: alice.id, tags: [featureTag.id] },
    { title: "Update dependencies", status: "BACKLOG" as const, assigneeId: null, tags: [] },
    { title: "Write API documentation", status: "BACKLOG" as const, assigneeId: bob.id, tags: [] },
  ];

  for (const t of tasks) {
    await prisma.task.create({
      data: {
        title: t.title,
        status: t.status,
        projectId: project.id,
        assigneeId: t.assigneeId,
        createdById: alice.id,
        tags: t.tags.length ? { create: t.tags.map((tagId) => ({ tagId })) } : undefined,
        statusHistory: { create: { toStatus: t.status, changedById: alice.id } },
      },
    });
  }

  console.log("Seed complete: alice@example.com / password123, bob@example.com / password123");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
