import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { Sidebar } from "@/components/sidebar";
import { MeetingDialog } from "@/components/meeting-dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TopRightAuth } from "@/components/top-right-auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function MeetingsPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const projects = await prisma.project.findMany({
    where: { clerkUserId: userId },
    orderBy: { createdAt: "desc" },
  });
  const project = projects[0] ?? null;

  return (
    <div className="flex min-h-screen gradient-bg">
      <Sidebar projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
      <main className="flex-1 p-6 space-y-4">
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">Meetings</h1>
            <p className="text-sm text-zinc-500 mt-0.5">Transcribe and review your meetings</p>
          </div>
          <TopRightAuth />
        </div>

        <Card className="p-4 glass-card animate-fade-in-up stagger-1 space-y-3">
          {project ? (
            <>
              <p className="text-sm text-zinc-500">
                Upload meeting audio/video URLs and browse transcripts below.
              </p>
              <MeetingDialog projectId={project.id} embedded />
            </>
          ) : (
            <>
              <p className="text-sm text-zinc-500">
                Create a project first to save meeting transcripts.
              </p>
              <Button asChild variant="secondary" className="hover-rise">
                <Link href="/projects/new">Create Project</Link>
              </Button>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
