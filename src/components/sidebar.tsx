import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export function Sidebar({ projects = [] as { id: string; name: string }[] }) {
  return (
    <aside className="w-64 border-r bg-white dark:bg-black p-4">
      <div className="text-xl font-semibold mb-4">GitGenius</div>
      <nav className="space-y-2">
        <Link
          href="/"
          className="block py-2 px-3 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          Dashboard
        </Link>
        <Link
          href="/qa"
          className="block py-2 px-3 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          Q&A
        </Link>
        <Link
          href="/meetings"
          className="block py-2 px-3 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          Meetings
        </Link>
        <Link
          href="/billing"
          className="block py-2 px-3 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          Billing
        </Link>
      </nav>
      <div className="mt-6 text-sm text-zinc-500">Your Projects</div>
      <div className="mt-2 space-y-1">
        {projects.map((p) => (
          <Link
            key={p.id}
            href={`/projects/${p.id}`}
            className="flex items-center justify-between py-2 px-3 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <span>{p.name}</span>
            <Badge>G</Badge>
          </Link>
        ))}
        <Link
          href="/projects/new"
          className="block py-2 px-3 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          + Create Project
        </Link>
      </div>
    </aside>
  );
}
