import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { parseRepoUrl, getRepoCommits } from "@/lib/github";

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
  });
  if (!project) return Response.json({ error: "Not found" }, { status: 404 });

  const storedCommits = await prisma.projectCommit.findMany({
    where: { projectId: id },
    orderBy: [{ committedAt: "desc" }, { createdAt: "desc" }],
  });
  if (storedCommits.length) {
    return Response.json(
      storedCommits.map((commit) => ({
        sha: commit.sha,
        message: commit.message,
        author: commit.author,
        avatarUrl: commit.avatarUrl,
        date: commit.committedAt?.toISOString(),
        url: commit.url,
        summary: commit.summary,
        additions: commit.additions,
        deletions: commit.deletions,
        changedFiles: commit.changedFiles,
      })),
    );
  }

  const { owner, repo } = parseRepoUrl(project.githubUrl);
  const commits = await getRepoCommits(owner, repo, {
    includeAllPages: true,
    perPage: 100,
  });
  return Response.json(commits);
}
