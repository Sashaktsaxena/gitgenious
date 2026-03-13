import { prisma } from "./prisma";
import { embedText } from "./ai";
import {
  getCommitDetails,
  getRepoTree,
  getFileContent,
  getRepoCommits,
  parseRepoUrl,
  getDefaultBranch,
  type RepoCommit,
  type RepoCommitDetails,
} from "./github";
import { summarizeCommitChanges } from "./commit-summary";
import { fetchRepoZip, listZipTextFiles } from "./archive";

function chunkContent(content: string, maxChars = 2000) {
  const chunks: string[] = [];
  let i = 0;
  while (i < content.length) {
    chunks.push(content.slice(i, i + maxChars));
    i += maxChars;
  }
  return chunks;
}

export async function ingestProjectRepo(projectId: string, githubUrl: string) {
  const { owner, repo } = parseRepoUrl(githubUrl);
  const results = await Promise.allSettled([
    ingestProjectDocuments(projectId, owner, repo),
    ingestProjectCommits(projectId, owner, repo),
  ]);

  if (results.every((result) => result.status === "rejected")) {
    throw new Error("Project ingestion failed");
  }
}

export async function retrieveTopChunks(
  projectId: string,
  question: string,
  k = 6,
) {
  let qvec: number[] = [];
  try {
    qvec = await embedText(question);
  } catch {
    // If embedding fails, return empty result to trigger route fallback
    return [];
  }
  // Use pgvector cosine distance operator <=>
  const rows: Array<{ content: string; distance: number }> =
    await prisma.$queryRawUnsafe(
      `SELECT content, embedding <=> $1::vector AS distance FROM "Chunk" c JOIN "Document" d ON c."documentId" = d.id WHERE d."projectId" = $2 ORDER BY embedding <=> $1::vector ASC LIMIT $3`,
      JSON.stringify(qvec),
      projectId,
      k,
    );
  return rows;
}

async function ingestProjectDocuments(
  projectId: string,
  owner: string,
  repo: string,
) {
  let branch = "main";
  try {
    branch = await getDefaultBranch(owner, repo);
  } catch {}

  try {
    const buf = await fetchRepoZip(owner, repo, branch);
    const files = await listZipTextFiles(buf);
    for (const file of files) {
      await storeDocumentChunks(projectId, file.path, branch, await file.getText());
    }
    return;
  } catch (archiveErr) {
    console.warn(
      "Archive ingestion failed, falling back to tree API",
      archiveErr,
    );
  }

  const tree = await getRepoTree(owner, repo);
  for (const node of tree) {
    if (!node.path) continue;
    const isCode =
      /\.(ts|tsx|js|jsx|py|rb|go|rs|java|md|json|yml|yaml|css|html)$/i.test(
        node.path,
      );
    if (!isCode) continue;
    try {
      const { content, sha } = await getFileContent(owner, repo, node.path);
      await storeDocumentChunks(projectId, node.path, sha, content);
    } catch (error) {
      console.warn("Skip path", node.path, error);
    }
  }
}

async function storeDocumentChunks(
  projectId: string,
  path: string,
  sha: string,
  content: string,
) {
  try {
    if (Buffer.byteLength(content, "utf8") > 2_000_000) return;
    const doc = await prisma.document.upsert({
      where: { projectId_path: { projectId, path } },
      update: { sha },
      create: { projectId, path, sha },
    });
    const parts = chunkContent(content);
    for (let idx = 0; idx < parts.length; idx++) {
      const text = parts[idx];
      let vec: number[] = [];
      try {
        vec = await embedText(text);
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 500));
        try {
          vec = await embedText(text);
        } catch (retryError) {
          console.warn("Embedding failed, skipping chunk", path, idx, retryError);
          continue;
        }
      }
      await prisma.$executeRawUnsafe(
        `INSERT INTO "Chunk" ("documentId", idx, content, embedding) VALUES ($1, $2, $3, $4::vector) ON CONFLICT ("documentId", idx) DO UPDATE SET content = EXCLUDED.content, embedding = EXCLUDED.embedding`,
        doc.id,
        idx,
        text,
        JSON.stringify(vec),
      );
    }
  } catch (error) {
    console.warn("Skip file", path, error);
  }
}

async function ingestProjectCommits(
  projectId: string,
  owner: string,
  repo: string,
) {
  const commits = await getRepoCommits(owner, repo, {
    includeAllPages: true,
    perPage: 100,
  });

  for (let start = 0; start < commits.length; start += 10) {
    const batch = commits.slice(start, start + 10);
    const detailedBatch = await Promise.all(
      batch.map((commit) => getCommitDetailsOrFallback(owner, repo, commit)),
    );
    const summaries = await summarizeCommitChanges(detailedBatch);

    await prisma.$transaction(
      detailedBatch.map((commit) =>
        prisma.projectCommit.upsert({
          where: {
            projectId_sha: {
              projectId,
              sha: commit.sha,
            },
          },
          update: buildProjectCommitRecord(projectId, commit, summaries.get(commit.sha)),
          create: buildProjectCommitRecord(projectId, commit, summaries.get(commit.sha)),
        }),
      ),
    );
  }
}

async function getCommitDetailsOrFallback(
  owner: string,
  repo: string,
  commit: RepoCommit,
): Promise<RepoCommitDetails> {
  try {
    return await getCommitDetails(owner, repo, commit.sha);
  } catch (error) {
    console.warn("Commit detail fetch failed", commit.sha, error);
    return {
      ...commit,
      additions: 0,
      deletions: 0,
      changedFiles: [],
      files: [],
    };
  }
}

function buildProjectCommitRecord(
  projectId: string,
  commit: RepoCommitDetails,
  summary?: string,
) {
  return {
    projectId,
    sha: commit.sha,
    message: commit.message,
    summary: summary ?? commit.message.split("\n")[0],
    author: commit.author,
    avatarUrl: commit.avatarUrl,
    committedAt: commit.date ? new Date(commit.date) : undefined,
    url: commit.url,
    additions: commit.additions,
    deletions: commit.deletions,
    changedFiles: commit.changedFiles,
  };
}
