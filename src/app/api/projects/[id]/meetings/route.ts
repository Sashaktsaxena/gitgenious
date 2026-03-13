import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { transcribeUrl } from "@/lib/assembly";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { title, audioUrl } = await req.json();
  if (!title || !audioUrl)
    return Response.json(
      { error: "Missing title or audioUrl" },
      { status: 400 },
    );
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return Response.json({ error: "Not found" }, { status: 404 });
  const t = await transcribeUrl(audioUrl);
  const meeting = await prisma.meeting.create({
    data: { projectId: project.id, title, transcript: JSON.stringify(t) },
  });
  return Response.json(meeting);
}
