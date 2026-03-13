import { Octokit } from "octokit";

const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

export type RepoCommit = {
  sha: string;
  message: string;
  author: string;
  avatarUrl?: string;
  date?: string;
  url: string;
  summary?: string;
  additions?: number;
  deletions?: number;
  changedFiles?: string[];
};

export type RepoCommitFile = {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  patch?: string;
};

export type RepoCommitDetails = RepoCommit & {
  additions: number;
  deletions: number;
  changedFiles: string[];
  files: RepoCommitFile[];
};

type GetRepoCommitsOptions = {
  perPage?: number;
  includeAllPages?: boolean;
  maxPages?: number;
};

type RepoInfo = {
  default_branch: string;
};

type RepoTreeEntry = {
  path: string;
  sha: string;
  size?: number;
  type: string;
};

type RepoFileContent = {
  content: string;
  sha: string;
};

type FetchRepoResponse = {
  default_branch: string;
};

type FetchTreeResponse = {
  tree: { path: string; type: string; size?: number }[];
};

type CommitFileResponse = {
  filename?: string | null;
  status?: string | null;
  additions?: number | null;
  deletions?: number | null;
  patch?: string | null;
};

type CommitDetailResponse = {
  sha: string;
  html_url: string;
  author?: { login?: string | null; avatar_url?: string | null } | null;
  commit: {
    message: string;
    author?: { name?: string | null; date?: string | null } | null;
    committer?: { date?: string | null } | null;
  };
  stats?: { additions?: number | null; deletions?: number | null } | null;
  files?: CommitFileResponse[] | null;
};

export async function getRepoCommits(
  owner: string,
  repo: string,
  options: number | GetRepoCommitsOptions = 20,
) {
  const query: GetRepoCommitsOptions =
    typeof options === "number" ? { perPage: options } : options;
  const perPage = Math.min(Math.max(query.perPage ?? 20, 1), 100);

  if (!query.includeAllPages) {
    const res = await octokit.request("GET /repos/{owner}/{repo}/commits", {
      owner,
      repo,
      per_page: perPage,
    });
    return res.data.map(mapCommit);
  }

  const commits: RepoCommit[] = [];
  let page = 1;

  while (true) {
    const res = await octokit.request("GET /repos/{owner}/{repo}/commits", {
      owner,
      repo,
      page,
      per_page: perPage,
    });
    const batch = res.data.map(mapCommit);
    commits.push(...batch);

    if (batch.length < perPage) {
      break;
    }

    page += 1;
    if (query.maxPages && page > query.maxPages) {
      break;
    }
  }

  return commits;
}

export async function getCommitDetails(
  owner: string,
  repo: string,
  ref: string,
): Promise<RepoCommitDetails> {
  const res = await octokit.request("GET /repos/{owner}/{repo}/commits/{ref}", {
    owner,
    repo,
    ref,
  });

  const data = res.data as CommitDetailResponse;
  const files = (data.files ?? [])
    .filter((file): file is CommitFileResponse & { filename: string } =>
      Boolean(file.filename),
    )
    .map((file) => ({
      filename: file.filename,
      status: file.status ?? "modified",
      additions: file.additions ?? 0,
      deletions: file.deletions ?? 0,
      patch: file.patch ?? undefined,
    }));

  return {
    ...mapCommit(data),
    additions: data.stats?.additions ?? files.reduce((sum, file) => sum + file.additions, 0),
    deletions: data.stats?.deletions ?? files.reduce((sum, file) => sum + file.deletions, 0),
    changedFiles: files.map((file) => file.filename),
    files,
  };
}

function mapCommit(c: {
  sha: string;
  html_url: string;
  author?: { login?: string | null; avatar_url?: string | null } | null;
  commit: {
    message: string;
    author?: { name?: string | null; date?: string | null } | null;
    committer?: { date?: string | null } | null;
  };
}): RepoCommit {
  return {
    sha: c.sha,
    message: c.commit.message,
    author: c.author?.login ?? c.commit.author?.name ?? "Unknown",
    avatarUrl: c.author?.avatar_url ?? undefined,
    date: c.commit.author?.date ?? c.commit.committer?.date ?? undefined,
    url: c.html_url,
  };
}

export function summarizeContributors(commits: RepoCommit[]) {
  const contributors = new Map<
    string,
    { author: string; commits: number; avatarUrl?: string; latestCommitAt?: string }
  >();

  for (const commit of commits) {
    const existing = contributors.get(commit.author);
    if (existing) {
      existing.commits += 1;
      if (!existing.avatarUrl && commit.avatarUrl) {
        existing.avatarUrl = commit.avatarUrl;
      }
      if (
        commit.date &&
        (!existing.latestCommitAt || commit.date > existing.latestCommitAt)
      ) {
        existing.latestCommitAt = commit.date;
      }
      continue;
    }

    contributors.set(commit.author, {
      author: commit.author,
      commits: 1,
      avatarUrl: commit.avatarUrl,
      latestCommitAt: commit.date,
    });
  }

  return Array.from(contributors.values()).sort((left, right) => {
    if (right.commits !== left.commits) {
      return right.commits - left.commits;
    }
    return left.author.localeCompare(right.author);
  });
}

export async function getRepoTree(owner: string, repo: string, ref?: string) {
  let branch = ref;
  if (!branch) {
    const repoInfo = await octokit.request("GET /repos/{owner}/{repo}", {
      owner,
      repo,
    });
    branch = (repoInfo.data as RepoInfo).default_branch;
  }
  const res = await octokit.request(
    "GET /repos/{owner}/{repo}/git/trees/{tree_sha}",
    {
      owner,
      repo,
      recursive: "1",
      tree_sha: `heads/${branch}`,
    },
  );
  const files = (res.data.tree ?? []).filter(
    (entry) =>
      entry.type === "blob" &&
      typeof entry.path === "string" &&
      typeof entry.sha === "string",
  );
  return files.map(({ path, sha, size }) => ({ path, sha, size }));
}

export async function getDefaultBranch(owner: string, repo: string) {
  const repoInfo = await octokit.request("GET /repos/{owner}/{repo}", {
    owner,
    repo,
  });
  return (repoInfo.data as RepoInfo).default_branch;
}

export async function getFileContent(
  owner: string,
  repo: string,
  path: string,
) {
  try {
    const res = await octokit.request(
      "GET /repos/{owner}/{repo}/contents/{path}",
      { owner, repo, path },
    );
    if (Array.isArray(res.data)) throw new Error("Path is a directory");
    const file = res.data as RepoFileContent;
    const content = Buffer.from(file.content, "base64").toString();
    const sha = file.sha;
    return { content, sha };
  } catch {
    // Fallback to raw content via default branch to reduce REST quotas
    try {
      const repoInfo = await octokit.request("GET /repos/{owner}/{repo}", {
        owner,
        repo,
      });
      const branch = (repoInfo.data as RepoInfo).default_branch;
      const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
      const resp = await fetch(rawUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          ...(process.env.GITHUB_TOKEN
            ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
            : {}),
        },
      });
      if (!resp.ok) throw new Error(`Raw fetch failed ${resp.status}`);
      const content = await resp.text();
      return { content, sha: "raw" };
    } catch (rawErr) {
      throw rawErr;
    }
  }
}

export function parseRepoUrl(url: string) {
  // https://github.com/<owner>/<repo>
  const m = url.match(/github.com\/(.+?)\/(.+?)(?:$|\?)/);
  if (!m) throw new Error("Invalid GitHub URL");
  return { owner: m[1], repo: m[2] };
}

// Fetch concatenated text from a repository for simple context-based Q&A.
export async function fetchRepoText(
  owner: string,
  repo: string,
): Promise<{ branch: string; text: string }> {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  // Determine default branch
  const repoResp = await fetch(
    `https://api.github.com/repos/${owner}/${repo}`,
    { headers },
  );
  if (!repoResp.ok) throw new Error(`Repo lookup failed: ${repoResp.status}`);
  const repoJson = (await repoResp.json()) as FetchRepoResponse;
  const branch = repoJson.default_branch as string;

  // Fetch tree recursively
  const treeResp = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    { headers },
  );
  if (!treeResp.ok) throw new Error(`Tree fetch failed: ${treeResp.status}`);
  const treeJson = (await treeResp.json()) as FetchTreeResponse;
  const entries = treeJson.tree;

  const allowedExt = new Set([
    "md",
    "ts",
    "tsx",
    "js",
    "jsx",
    "json",
    "yml",
    "yaml",
    "py",
    "go",
    "rs",
    "java",
    "rb",
    "php",
    "css",
    "scss",
    "c",
    "h",
    "cpp",
    "cs",
    "html",
  ]);
  let total = 0;
  let out = "";
  for (const e of entries) {
    if (e.type !== "blob") continue;
    const ext = e.path.split(".").pop() || "";
    if (!allowedExt.has(ext)) continue;
    if (e.size && e.size > 200_000) continue;
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${e.path}`;
    const fileResp = await fetch(rawUrl, { headers });
    if (!fileResp.ok) continue;
    const text = await fileResp.text();
    if (/[\x00-\x08\x0E-\x1F]/.test(text)) continue;
    const chunk = `\n\n# File: ${e.path}\n${text}`;
    total += chunk.length;
    if (total > 900_000) break;
    out += chunk;
  }
  return { branch, text: out };
}
