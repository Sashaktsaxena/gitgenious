import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ingestProjectRepo } from "@/lib/rag";
import { TopRightAuth } from "@/components/top-right-auth";
import { CreateProjectActions } from "@/components/create-project-actions";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  async function action(formData: FormData) {
    "use server";
    const { userId: currentUserId } = await auth();
    if (!currentUserId) {
      redirect("/sign-in");
    }
    const name = String(formData.get("name") ?? "").trim();
    const githubUrl = String(formData.get("githubUrl") ?? "").trim();
    if (!name || !githubUrl) return;
    const project = await prisma.project.create({
      data: { name, githubUrl, clerkUserId: currentUserId },
    });
    // Start ingestion in background so the form returns quickly
    setTimeout(() => {
      ingestProjectRepo(project.id, project.githubUrl).catch((e) =>
        console.error("Ingestion error", e),
      );
    }, 0);
    redirect(`/projects/${project.id}`);
  }
  return (
    <div className="min-h-screen gradient-bg flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 animate-fade-in">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900">New Project</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Connect a GitHub repository</p>
        </div>
        <TopRightAuth />
      </div>
      <div className="flex flex-1 items-start justify-start px-6 pb-10">
        <Card className="w-full max-w-xl p-6 glass-card hover-rise animate-fade-in-up stagger-1">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold text-lg">Create Project</div>
            <Badge className="pulse-ring">New</Badge>
          </div>
          <div className="text-sm text-muted-foreground mb-5">
            Link your GitHub repository to start ingesting code and ask
            questions with context.
          </div>
          <form action={action} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Project name</label>
              <Input name="name" placeholder="e.g., GitGenius" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">GitHub URL</label>
              <Input
                name="githubUrl"
                placeholder="https://github.com/owner/repo"
              />
              <div className="text-xs text-muted-foreground">
                We’ll fetch the default branch, embed your code for semantic
                search, and generate commit-by-commit change summaries.
              </div>
            </div>
            <CreateProjectActions />
          </form>
        </Card>
      </div>
    </div>
  );
}
