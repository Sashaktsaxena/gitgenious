import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RepoCommit, summarizeContributors } from "@/lib/github";

type ProjectDashboardProps = {
  commits: RepoCommit[];
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function ProjectDashboard({ commits }: ProjectDashboardProps) {
  const contributors = summarizeContributors(commits);
  const latestCommit = commits[0];
  const topContributorCount = contributors[0]?.commits ?? 1;

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <MetricCard label="Total commits" value={String(commits.length)} />
        <MetricCard label="Developers" value={String(contributors.length)} />
        <MetricCard
          label="Latest activity"
          value={latestCommit?.date ? formatDate(latestCommit.date) : "No activity"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">All commits</h2>
              <p className="text-sm text-zinc-500">
                Full project commit history from GitHub.
              </p>
            </div>
            <Badge variant="secondary">{commits.length}</Badge>
          </div>

          {commits.length ? (
            <ul className="max-h-[42rem] space-y-3 overflow-y-auto pr-2">
              {commits.map((commit) => {
                const [title, ...details] = commit.message.split("\n");

                return (
                  <li
                    key={commit.sha}
                    className="flex items-start gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3"
                  >
                    <Avatar name={commit.author} avatarUrl={commit.avatarUrl} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <a
                          href={commit.url}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate font-medium text-zinc-950 hover:underline"
                        >
                          {title}
                        </a>
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px]"
                        >
                          {commit.sha.slice(0, 7)}
                        </Badge>
                      </div>
                      {!!details.length && (
                        <p className="line-clamp-2 text-sm text-zinc-500">
                          {details.join(" ")}
                        </p>
                      )}
                      {commit.summary && (
                        <p className="text-sm leading-6 text-zinc-700">
                          {commit.summary}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-500">
                        <span>{commit.author}</span>
                        <span className="text-zinc-300">•</span>
                        <span>
                          {commit.date ? formatDate(commit.date) : "Unknown date"}
                        </span>
                        {typeof commit.additions === "number" && typeof commit.deletions === "number" && (
                          <>
                            <span className="text-zinc-300">•</span>
                            <span>+{commit.additions} / -{commit.deletions}</span>
                          </>
                        )}
                        {!!commit.changedFiles?.length && (
                          <>
                            <span className="text-zinc-300">•</span>
                            <span>{commit.changedFiles.length} files</span>
                          </>
                        )}
                      </div>
                      {!!commit.changedFiles?.length && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {commit.changedFiles.slice(0, 4).map((path) => (
                            <Badge
                              key={path}
                              variant="outline"
                              className="max-w-full truncate"
                            >
                              {path}
                            </Badge>
                          ))}
                          {commit.changedFiles.length > 4 && (
                            <Badge variant="outline">
                              +{commit.changedFiles.length - 4} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">
              No commits found for this repository.
            </p>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Contributor chart</h2>
            <p className="text-sm text-zinc-500">
              Developers ranked by commit count for this project.
            </p>
          </div>

          {contributors.length ? (
            <div className="max-h-[42rem] space-y-4 overflow-y-auto pr-1">
              {contributors.map((contributor) => {
                const width = `${(contributor.commits / topContributorCount) * 100}%`;

                return (
                  <div key={contributor.author} className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={contributor.author}
                          avatarUrl={contributor.avatarUrl}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-zinc-950">
                            {contributor.author}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {contributor.latestCommitAt
                              ? `Latest commit ${formatDate(contributor.latestCommitAt)}`
                              : "No timestamp available"}
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary">{contributor.commits}</Badge>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full rounded-full bg-linear-to-r from-sky-500 via-cyan-500 to-emerald-500"
                        style={{ width }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              Contributor data will appear after GitHub commits are available.
            </p>
          )}
        </Card>
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="gap-2 p-4">
      <div className="text-sm text-zinc-500">{label}</div>
      <div className="text-2xl font-semibold tracking-tight text-zinc-950">
        {value}
      </div>
    </Card>
  );
}

function Avatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl?: string;
}) {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={name}
        width={40}
        height={40}
        className="h-10 w-10 rounded-full border border-zinc-200 object-cover"
      />
    );
  }

  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white">
      {getInitials(name)}
    </div>
  );
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}