import { Sidebar } from "@/components/sidebar";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { TopRightAuth } from "@/components/top-right-auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function Home() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const projects = await prisma.project.findMany({
    where: { clerkUserId: userId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex min-h-screen gradient-bg">
      <Sidebar projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
      <main className="flex-1 p-6 space-y-5 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              Dashboard
            </h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              Your GitGenius workspace
            </p>
          </div>
          <TopRightAuth />
        </div>

        {/* GitGenius features */}
        <Card className="p-5 glass-card animate-fade-in-up stagger-1">
          <div className="mb-3 font-semibold text-sm">GitGenius features</div>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            <li className="rounded-xl border border-zinc-200 bg-white/90 p-4">
              <div className="text-sm font-semibold text-zinc-900">Repository ingestion</div>
              <div className="mt-1 text-xs text-zinc-500">
                Ingest code from GitHub repositories for context-aware analysis.
              </div>
            </li>
            <li className="rounded-xl border border-zinc-200 bg-white/90 p-4">
              <div className="text-sm font-semibold text-zinc-900">Code Q&A</div>
              <div className="mt-1 text-xs text-zinc-500">
                Ask natural-language questions and get grounded answers from your codebase.
              </div>
            </li>
            <li className="rounded-xl border border-zinc-200 bg-white/90 p-4">
              <div className="text-sm font-semibold text-zinc-900">Commit intelligence</div>
              <div className="mt-1 text-xs text-zinc-500">
                Track recent commits and contributor activity from linked projects.
              </div>
            </li>
            <li className="rounded-xl border border-zinc-200 bg-white/90 p-4">
              <div className="text-sm font-semibold text-zinc-900">Meeting transcripts</div>
              <div className="mt-1 text-xs text-zinc-500">
                Transcribe team meetings and keep searchable project discussions.
              </div>
            </li>
            <li className="rounded-xl border border-zinc-200 bg-white/90 p-4">
              <div className="text-sm font-semibold text-zinc-900">Project isolation</div>
              <div className="mt-1 text-xs text-zinc-500">
                Every signed-in user sees only their own projects and data.
              </div>
            </li>
            <li className="rounded-xl border border-zinc-200 bg-white/90 p-4">
              <div className="text-sm font-semibold text-zinc-900">Fast workflow</div>
              <div className="mt-1 text-xs text-zinc-500">
                Create projects quickly and jump straight into analysis and meetings.
              </div>
            </li>
          </ul>
        </Card>

        {/* Projects list */}
        <Card className="p-5 glass-card animate-fade-in-up stagger-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="font-semibold text-sm">Your projects</div>
            <Link
              href="/projects/new"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
            >
              + New project
            </Link>
          </div>

          {projects.length ? (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((p, i) => (
                <li
                  key={p.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${i * 40 + 80}ms` }}
                >
                  <Link
                    href={`/projects/${p.id}`}
                    className="block rounded-xl border border-zinc-200 bg-white/90 p-3 transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm"
                  >
                    <div className="mb-1 truncate text-sm font-semibold text-zinc-900">
                      {p.name}
                    </div>
                    <div className="truncate text-xs text-zinc-500">
                      {p.githubUrl}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white/70 p-5 text-sm text-zinc-500">
              You don&apos;t have any projects yet. Create one to get started.
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}

