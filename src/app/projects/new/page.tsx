import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { ingestProjectRepo } from "@/lib/rag";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function NewProjectPage() {
  async function action(formData: FormData) {
    "use server";
    const name = String(formData.get("name") ?? "").trim();
    const githubUrl = String(formData.get("githubUrl") ?? "").trim();
    if (!name || !githubUrl) return;
    const project = await prisma.project.create({ data: { name, githubUrl } });
    // Start ingestion in background so the form returns quickly
    setTimeout(() => {
      ingestProjectRepo(project.id, project.githubUrl).catch((e) =>
        console.error("Ingestion error", e),
      );
    }, 0);
    redirect(`/projects/${project.id}`);
  }
  return (
    <div className="p-6 min-h-screen gradient-bg">
      <div className="max-w-xl">
        <Card className="p-6 glass-card hover-rise">
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold text-lg">Create Project</div>
            <Badge className="pulse-ring">New</Badge>
          </div>
          <div className="text-sm text-muted-foreground mb-4">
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
            <div className="flex items-center gap-3">
              <Button type="submit" className="btn-shine">
                Create Project
              </Button>
              <Button variant="outline" className="hover-rise">
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
