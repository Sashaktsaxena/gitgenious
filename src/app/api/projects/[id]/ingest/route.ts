import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ingestProjectRepo } from "@/lib/rag";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return Response.json({ error: "Not found" }, { status: 404 });
  await ingestProjectRepo(project.id, project.githubUrl);
  return Response.json({ ok: true });
}
