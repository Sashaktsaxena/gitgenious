import { GoogleGenAI } from "@google/genai";
import { fetchRepoText } from "@/lib/github";

const apiKey = process.env.GOOGLE_API_KEY ?? "";
// Use default API version; preview models work here.
export const genAI = new GoogleGenAI({ apiKey });

export async function embedText(text: string) {
  const res = await genAI.models.embedContent({
    model: "text-embedding-004",
    contents: [text],
  } as any);
  const embedding =
    (res as any)?.embeddings?.[0]?.values ??
    (res as any)?.embedding?.values ??
    [];
  return embedding;
}

export async function answerWithContext(question: string, context: string) {
  const prompt = `You are GitGenius, an assistant for a GitHub repo. Use the provided repository context to answer the question. If unsure, say you don't know.\n\nQuestion: ${question}\n\nContext:\n${context}`;
  const res = await genAI.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });
  return (res as any).text ?? "";
}

// Fallback: answer a question directly from a repo by fetching text
export async function askRepo(question: string, owner: string, repo: string) {
  const { branch, text } = await fetchRepoText(owner, repo);
  const system = [
    "You are GitGenius. Answer strictly using the repository context.",
    `Repo: ${owner}/${repo}@${branch}`,
    "If unsure, say you don't know.",
  ].join("\n");
  const prompt = `${system}\n\nQuestion:\n${question}\n\nRepository context:\n${text}`;
  const res = await genAI.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });
  return (res as any).text ?? "";
}

export async function summarizeMeetingTranscript(transcriptText: string) {
  if (!apiKey || !transcriptText.trim()) {
    return "";
  }

  const prompt = [
    "You are GitGenius.",
    "Summarize this meeting transcript in 4-6 concise bullet points.",
    "Then provide an 'Action Items' section with owners if mentioned.",
    "Keep it short and practical.",
    "",
    "Transcript:",
    transcriptText,
  ].join("\n");

  const res = await genAI.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });
  return ((res as any).text ?? "").trim();
}
