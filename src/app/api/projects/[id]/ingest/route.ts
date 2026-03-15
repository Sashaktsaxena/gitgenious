import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ingestProjectRepo } from "@/lib/rag";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const project = await prisma.project.findFirst({
    where: { id, clerkUserId: userId },
  });
  if (!project) return Response.json({ error: "Not found" }, { status: 404 });
  await ingestProjectRepo(project.id, project.githubUrl);
  return Response.json({ ok: true });
}
