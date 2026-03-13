import { Sidebar } from "@/components/sidebar";
import { prisma } from "@/lib/prisma";
import { parseRepoUrl, getRepoCommits } from "@/lib/github";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { headers } from "next/headers";

export default async function Home() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
  });
  const project = projects[0] ?? null;
  let commits: Array<{
    sha: string;
    message: string;
    author: string;
    avatarUrl?: string;
    date?: string;
  }> = [];
  if (project) {
    try {
      const { owner, repo } = parseRepoUrl(project.githubUrl);
      commits = await getRepoCommits(owner, repo, 20);
    } catch {}
  }
  return (
    <div className="flex min-h-screen gradient-bg dark:bg-black">
      <Sidebar projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
      <main className="flex-1 p-6 space-y-6">
        {project ? (
          <Card className="p-4 glass-card hover-rise">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-zinc-500">
                  This project is linked to
                </div>
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 hover:underline transition-colors"
                >
                  {project.githubUrl}
                </a>
              </div>
              <Button variant="outline" className="hover-rise">
                Invite a team member
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="p-4 glass-card hover-rise">
            Create a project to link a GitHub repo.
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-4 md:col-span-2 space-y-3 glass-card hover-rise">
            <div className="font-semibold">Ask a question</div>
            <QuestionForm projectId={project?.id} />
          </Card>
          <Card className="p-4 glass-card hover-rise">
            <div className="font-semibold mb-2">Create a new meeting</div>
            <MeetingForm projectId={project?.id} />
          </Card>
        </div>

        <Card className="p-4 glass-card hover-rise">
          <div className="font-semibold mb-3">Recent commits</div>
          <ul className="space-y-3">
            {commits.map((c) => (
              <li key={c.sha} className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-linear-to-br from-zinc-200 to-zinc-300" />
                <div>
                  <div className="font-medium">{c.message}</div>
                  <div className="text-sm text-zinc-500">{c.author}</div>
                </div>
              </li>
            ))}
            {!commits.length && (
              <div className="text-sm text-zinc-500">No commits yet.</div>
            )}
          </ul>
        </Card>
      </main>
    </div>
  );
}

function QuestionForm({ projectId }: { projectId?: string | null }) {
  async function action(formData: FormData) {
    "use server";
    const question = String(formData.get("question") ?? "").trim();
    if (!projectId || !question) return;
    const h = await headers();
    const host = h.get("host");
    const proto = h.get("x-forwarded-proto") ?? "http";
    const base = host ? `${proto}://${host}` : "";
    const res = await fetch(`${base}/api/projects/${projectId}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    return await res.json();
  }

  return (
    <form action={action} className="space-y-3">
      <Textarea
        name="question"
        placeholder="Which file should I edit to change the home page?"
      />
      <Button type="submit" className="btn-shine">
        Ask GitGenius
      </Button>
    </form>
  );
}

function MeetingForm({ projectId }: { projectId?: string | null }) {
  async function action(formData: FormData) {
    "use server";
    const title = String(formData.get("title") ?? "").trim();
    const audioUrl = String(formData.get("audioUrl") ?? "").trim();
    if (!projectId || !title || !audioUrl) return;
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
    <form action={action} className="space-y-3">
      <Input name="title" placeholder="Meeting title" />
      <Input name="audioUrl" placeholder="Audio URL (mp3/wav)" />
      <Button type="submit" variant="secondary" className="hover-rise">
        Upload Meeting
      </Button>
    </form>
  );
}
