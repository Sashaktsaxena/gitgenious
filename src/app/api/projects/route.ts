import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ingestProjectRepo } from "@/lib/rag";

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const { name, githubUrl } = body;
  if (!name || !githubUrl) {
    return Response.json(
      { error: "Missing name or githubUrl" },
      { status: 400 },
    );
  }
  const project = await prisma.project.create({
    data: { name, githubUrl, clerkUserId: userId },
  });
  // Kick off ingestion asynchronously so the request returns fast
  setTimeout(() => {
    ingestProjectRepo(project.id, project.githubUrl).catch((e) =>
      console.error("Ingestion error", e),
    );
  }, 0);
  return Response.json(project);
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const projects = await prisma.project.findMany({
    where: { clerkUserId: userId },
    orderBy: { createdAt: "desc" },
  });
  return Response.json(projects);
}
