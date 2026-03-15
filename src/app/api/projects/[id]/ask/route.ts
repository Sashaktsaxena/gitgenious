import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { retrieveTopChunks } from "@/lib/rag";
import { answerWithContext } from "@/lib/ai";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { question } = await req.json();
  if (!question)
    return Response.json({ error: "Missing question" }, { status: 400 });
  const { id } = await params;
  const project = await prisma.project.findFirst({
    where: { id, clerkUserId: userId },
  });
  if (!project) return Response.json({ error: "Not found" }, { status: 404 });
  let chunks: Array<{ content: string; distance: number }> = [];
  try {
    chunks = await retrieveTopChunks(project.id, question, 6);
  } catch (e) {
    console.warn("retrieveTopChunks failed", e);
  }
  if (chunks.length === 0) {
    // Fallback: basic repo context via GitHub raw fetch
    try {
      const { owner, repo } = (await import("@/lib/github")).parseRepoUrl(
        project.githubUrl,
      );
      const { askRepo } = await import("@/lib/ai");
      const answer = await askRepo(question, owner, repo);
      await prisma.qA.create({
        data: { projectId: project.id, question, answer },
      });
      return Response.json({ answer, chunks: [] });
    } catch (e: any) {
      return Response.json(
        { error: e.message || "Failed to answer" },
        { status: 500 },
      );
    }
  }
  const context = chunks.map((c) => `---\n${c.content}`).join("\n");
  const answer = await answerWithContext(question, context);
  await prisma.qA.create({ data: { projectId: project.id, question, answer } });
  return Response.json({ answer, chunks });
}
