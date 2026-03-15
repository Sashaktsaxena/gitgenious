import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { transcribeUrl } from "@/lib/assembly";
import { summarizeMeetingTranscript } from "@/lib/ai";

export async function GET(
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
    select: { id: true },
  });
  if (!project) return Response.json({ error: "Not found" }, { status: 404 });
  const meetings = await prisma.meeting.findMany({
    where: { projectId: project.id },
    orderBy: { createdAt: "desc" },
  });
  return Response.json(meetings);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const { title, audioUrl } = await req.json();
    if (!title || !audioUrl)
      return Response.json(
        { error: "Missing title or audioUrl" },
        { status: 400 },
      );
    const project = await prisma.project.findFirst({
      where: { id, clerkUserId: userId },
    });
    if (!project) return Response.json({ error: "Not found" }, { status: 404 });
    const t = await transcribeUrl(audioUrl);

    const transcriptText = typeof (t as any)?.text === "string" ? (t as any).text : "";
    let summary = "";
    if (transcriptText.trim()) {
      try {
        summary = await summarizeMeetingTranscript(transcriptText);
      } catch {
        // Summary generation should not block meeting creation.
      }
    }

    const meeting = await prisma.meeting.create({
      data: {
        projectId: project.id,
        title,
        transcript: JSON.stringify(t),
        summary: summary || null,
      },
    });
    return Response.json(meeting);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Meeting transcription failed";
    return Response.json({ error: message }, { status: 502 });
  }
}
