import { Sidebar } from "@/components/sidebar";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getRepoCommits, parseRepoUrl, type RepoCommit } from "@/lib/github";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QAClient } from "@/components/qa-client";
import { ProjectDashboard } from "@/components/project-dashboard";
import { TopRightAuth } from "@/components/top-right-auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const { id } = await params;
  // Guard against bad routes with missing params
  if (!id) {
    redirect("/");
  }
  const projects = await prisma.project.findMany({
    where: { clerkUserId: userId },
    orderBy: { createdAt: "desc" },
  });
  const project = await prisma.project.findFirst({
    where: { id, clerkUserId: userId },
  });
  if (!project) {
    redirect("/");
  }
  const storedCommits = await prisma.projectCommit.findMany({
    where: { projectId: id },
    orderBy: [{ committedAt: "desc" }, { createdAt: "desc" }],
  });
  let commits: RepoCommit[] = storedCommits.map((commit) => ({
    sha: commit.sha,
    message: commit.message,
    author: commit.author,
    avatarUrl: commit.avatarUrl ?? undefined,
    date: commit.committedAt?.toISOString(),
    url: commit.url,
    summary: commit.summary,
    additions: commit.additions,
    deletions: commit.deletions,
    changedFiles: commit.changedFiles,
  }));
  if (!commits.length) {
    try {
      const { owner, repo } = parseRepoUrl(project.githubUrl);
      commits = await getRepoCommits(owner, repo, {
        includeAllPages: true,
        perPage: 100,
      });
    } catch {}
  }
  return (
    <div className="flex min-h-screen gradient-bg dark:bg-black">
      <Sidebar projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
      <main className="flex-1 p-6 space-y-5 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">{project.name}</h1>
            <p className="text-sm text-zinc-500 mt-0.5">Project overview &amp; commit history</p>
          </div>
          <TopRightAuth />
        </div>

        {/* Repo card */}
        <Card className="p-4 glass-card hover-rise animate-fade-in-up stagger-1">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white text-xs font-bold">
                GH
              </div>
              <div className="min-w-0">
                <div className="text-xs text-zinc-500 mb-0.5">Linked repository</div>
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors truncate block"
                >
                  {project.githubUrl}
                </a>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <form action={ingestAction.bind(null, project.id)}>
                <Button variant="secondary" type="submit" className="hover-rise">
                  Ingest Repo
                </Button>
              </form>
            </div>
          </div>
        </Card>

        <div className="animate-fade-in-up stagger-2">
          <ProjectDashboard commits={commits} />
        </div>

        <Card className="p-5 space-y-3 glass-card hover-rise animate-fade-in-up stagger-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <div className="font-semibold text-sm">Ask a question</div>
          </div>
          <QAClient projectId={project.id} />
        </Card>
      </main>
    </div>
  );
}

async function ingestAction(projectId: string) {
  "use server";
  const h = await headers();
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  const cookie = h.get("cookie") ?? "";
  const base = host ? `${proto}://${host}` : "";
  await fetch(`${base}/api/projects/${projectId}/ingest`, {
    method: "POST",
    headers: cookie ? { cookie } : undefined,
  });
}


