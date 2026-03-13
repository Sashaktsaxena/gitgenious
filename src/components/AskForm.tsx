"use client";
import { useState } from "react";

export function AskForm() {
  const [owner, setOwner] = useState("");
  const [repo, setRepo] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAnswer(null);
    setError(null);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, repo, question }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed");
      setAnswer(json.answer);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-2">
        <input
          placeholder="owner (e.g. vercel)"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
          className="border p-2 w-full"
        />
        <input
          placeholder="repo (e.g. next.js)"
          value={repo}
          onChange={(e) => setRepo(e.target.value)}
          className="border p-2 w-full"
        />
        <textarea
          placeholder="Ask a question about the repo…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="border p-2 w-full min-h-[120px]"
        />
        <button type="submit" className="border px-3 py-2" disabled={loading}>
          {loading ? "Thinking…" : "Ask"}
        </button>
      </form>
      {error && <div className="text-red-600">{error}</div>}
      {answer && (
        <pre className="whitespace-pre-wrap border p-3 bg-gray-50">
          {answer}
        </pre>
      )}
    </div>
  );
}
