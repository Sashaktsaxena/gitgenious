import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ingestProjectRepo } from "@/lib/rag";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, githubUrl } = body;
  if (!name || !githubUrl) {
    return Response.json(
      { error: "Missing name or githubUrl" },
      { status: 400 },
    );
  }
  const project = await prisma.project.create({ data: { name, githubUrl } });
  // Kick off ingestion asynchronously so the request returns fast
  setTimeout(() => {
    ingestProjectRepo(project.id, project.githubUrl).catch((e) =>
      console.error("Ingestion error", e),
    );
  }, 0);
  return Response.json(project);
}

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
  });
  return Response.json(projects);
}
