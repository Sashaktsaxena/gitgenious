import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseRepoUrl, getRepoCommits } from "@/lib/github";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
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
