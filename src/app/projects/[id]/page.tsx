import { Sidebar } from "@/components/sidebar";
import { prisma } from "@/lib/prisma";
import { getRepoCommits, parseRepoUrl, type RepoCommit } from "@/lib/github";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QAClient } from "@/components/qa-client";
import { ProjectDashboard } from "@/components/project-dashboard";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Guard against bad routes with missing params
  if (!id) {
    redirect("/");
  }
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
  });
  const project = await prisma.project.findUnique({ where: { id } });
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
    <div className="flex min-h-screen bg-zinc-50 dark:bg-black">
      <Sidebar projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
      <main className="flex-1 p-6 space-y-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-zinc-500">
                This project is linked to
              </div>
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline"
              >
                {project.githubUrl}
              </a>
            </div>
            <form action={ingestAction.bind(null, project.id)}>
              <Button variant="secondary" type="submit">
                Ingest Repo
              </Button>
            </form>
          </div>
        </Card>

        <ProjectDashboard commits={commits} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 md:col-span-2 space-y-2">
            <div className="font-semibold">Ask a question</div>
            <QAClient projectId={project.id} />
          </Card>
          <Card className="p-4">
            <div className="font-semibold mb-2">Create a new meeting</div>
            <MeetingForm projectId={project.id} />
          </Card>
        </div>
      </main>
    </div>
  );
}

async function ingestAction(projectId: string) {
  "use server";
  const h = await headers();
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  const base = host ? `${proto}://${host}` : "";
  await fetch(`${base}/api/projects/${projectId}/ingest`, { method: "POST" });
}

function MeetingForm({ projectId }: { projectId: string }) {
  async function action(formData: FormData) {
    "use server";
    const title = String(formData.get("title") ?? "").trim();
    const audioUrl = String(formData.get("audioUrl") ?? "").trim();
    if (!title || !audioUrl) return;
    const h = await headers();
    const host = h.get("host");
    const proto = h.get("x-forwarded-proto") ?? "http";
    const base = host ? `${proto}://${host}` : "";
    const res = await fetch(`${base}/api/projects/${projectId}/meetings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, audioUrl }),
    });
    return await res.json();
  }

  return (
    <form action={action} className="space-y-2">
      <Input name="title" placeholder="Meeting title" />
      <Input name="audioUrl" placeholder="Audio URL (mp3/wav)" />
      <Button type="submit" variant="secondary">
        Upload Meeting
      </Button>
    </form>
  );
}
