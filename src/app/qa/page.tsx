import { Sidebar } from "@/components/sidebar";
import { auth } from "@clerk/nextjs/server";
import { AskForm } from "@/components/AskForm";
import { TopRightAuth } from "@/components/top-right-auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function QAPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const projects = await prisma.project.findMany({
    where: { clerkUserId: userId },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-black">
      <Sidebar projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
      <main className="flex-1 p-6 space-y-4">
        <div className="flex items-center justify-end">
          <TopRightAuth />
        </div>
        <div className="text-xl font-semibold">Ask about any GitHub repo</div>
        <AskForm />
      </main>
    </div>
  );
}
