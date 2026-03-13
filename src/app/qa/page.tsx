import { Sidebar } from "@/components/sidebar";
import { AskForm } from "@/components/AskForm";
import { prisma } from "@/lib/prisma";

export default async function QAPage() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-black">
      <Sidebar projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
      <main className="flex-1 p-6 space-y-4">
        <div className="text-xl font-semibold">Ask about any GitHub repo</div>
        <AskForm />
      </main>
    </div>
  );
}
