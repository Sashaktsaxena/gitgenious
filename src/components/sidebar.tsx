"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { LayoutDashboard, Video, Plus, Zap, GitBranch } from "lucide-react";

export function Sidebar({ projects = [] as { id: string; name: string }[] }) {
  const pathname = usePathname();

  return (
    <aside className="w-64 shrink-0 border-r border-zinc-200/80 bg-white/90 backdrop-blur-sm flex flex-col shadow-sm animate-slide-in-left">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-zinc-100">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:rotate-3">
            <Zap className="h-4 w-4" />
          </div>
          <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-zinc-900 to-zinc-500 bg-clip-text text-transparent">
            GitGenius
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto styled-scroll">
        <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
          Navigation
        </p>
        <NavLink href="/" icon={<LayoutDashboard className="h-4 w-4" />} active={pathname === "/"}>
          Dashboard
        </NavLink>
        <NavLink href="/meetings" icon={<Video className="h-4 w-4" />} active={pathname.startsWith("/meetings")}>
          Meetings
        </NavLink>

        <div className="pt-5">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
            Your Projects
          </p>
          <div className="space-y-0.5">
            {projects.map((p) => {
              const active = pathname === `/projects/${p.id}`;
              return (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className={`nav-link flex items-center justify-between py-2 px-3 rounded-lg text-sm gap-2 ${
                    active
                      ? "nav-link-active"
                      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GitBranch className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <span className="truncate">{p.name}</span>
                  </div>
                  <Badge className="text-[10px] px-1.5 py-0 h-4 shrink-0 bg-zinc-100 text-zinc-500 border-zinc-200 font-normal">
                    G
                  </Badge>
                </Link>
              );
            })}
            <Link
              href="/projects/new"
              className="nav-link flex items-center gap-2 py-2 px-3 rounded-lg text-sm text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Project
            </Link>
          </div>
        </div>
      </nav>
    </aside>
  );
}

function NavLink({
  href,
  icon,
  active,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`nav-link flex items-center gap-2.5 py-2 px-3 rounded-lg text-sm ${
        active
          ? "nav-link-active"
          : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
      }`}
    >
      <span className={active ? "text-zinc-800" : "text-zinc-400"}>{icon}</span>
      {children}
    </Link>
  );
}
