import { genAI } from "@/lib/ai";
import { type RepoCommitDetails } from "@/lib/github";

type CommitSummaryRecord = {
  sha: string;
  summary: string;
};

const BATCH_SIZE = 8;
const MAX_FILES_PER_COMMIT = 10;
const MAX_PATCH_CHARS = 400;

export async function summarizeCommitChanges(commits: RepoCommitDetails[]) {
  const summaries = new Map<string, string>();

  for (let start = 0; start < commits.length; start += BATCH_SIZE) {
    const batch = commits.slice(start, start + BATCH_SIZE);

    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: buildPrompt(batch),
      });
      const parsed = parseSummaryResponse(response.text ?? "");

      for (const item of parsed) {
        if (item.sha && item.summary) {
          summaries.set(item.sha, item.summary.trim());
        }
      }
    } catch (error) {
      console.warn("Commit summary generation failed", error);
    }

    for (const commit of batch) {
      if (!summaries.has(commit.sha)) {
        summaries.set(commit.sha, buildFallbackSummary(commit));
      }
    }
  }

  return summaries;
}

function buildPrompt(commits: RepoCommitDetails[]) {
  const payload = commits.map((commit) => ({
    sha: commit.sha,
    message: commit.message,
    author: commit.author,
    additions: commit.additions,
    deletions: commit.deletions,
    changedFiles: commit.files.slice(0, MAX_FILES_PER_COMMIT).map((file) => ({
      filename: file.filename,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions,
      patch: truncatePatch(file.patch),
    })),
  }));

  return [
    "You analyze git commits.",
    "For each commit, explain what changed in plain English using only the provided commit message and diff metadata.",
    "Return strict JSON as an array of objects with this shape: [{\"sha\":\"...\",\"summary\":\"...\"}].",
    "Each summary must be 1 or 2 concise sentences and should not invent behavior that is not supported by the diff.",
    "If the diff is limited, say which files were touched and the likely scope.",
    "Commit data:",
    JSON.stringify(payload),
  ].join("\n\n");
}

function parseSummaryResponse(text: string): CommitSummaryRecord[] {
  const cleaned = text.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();

  const parsed = JSON.parse(cleaned) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error("Expected an array of commit summaries");
  }

  return parsed.flatMap((item) => {
    if (!isCommitSummaryRecord(item)) {
      return [];
    }
    return [{ sha: item.sha, summary: item.summary }];
  });
}

function isCommitSummaryRecord(value: unknown): value is CommitSummaryRecord {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Record<string, unknown>;
  return typeof record.sha === "string" && typeof record.summary === "string";
}

function truncatePatch(patch?: string) {
  if (!patch) {
    return undefined;
  }

  return patch.length > MAX_PATCH_CHARS
    ? `${patch.slice(0, MAX_PATCH_CHARS)}...`
    : patch;
}

function buildFallbackSummary(commit: RepoCommitDetails) {
  const files = commit.changedFiles.slice(0, 3);
  const fileText = files.length
    ? ` touching ${files.join(", ")}${commit.changedFiles.length > files.length ? ` and ${commit.changedFiles.length - files.length} more files` : ""}`
    : "";

  return `${commit.message.split("\n")[0]}${fileText}. Net change: +${commit.additions} / -${commit.deletions}.`;
}