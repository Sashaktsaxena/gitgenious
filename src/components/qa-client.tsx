"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function QAClient({ projectId }: { projectId: string }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [chunks, setChunks] = useState<Array<{ content: string }> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setAnswer(null);
    setError(null);
    setChunks(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed");
      setAnswer(json.answer);
      setChunks(json.chunks || null);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={onAsk} className="space-y-2">
        <Textarea
          name="question"
          placeholder="Ask about this repo"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <Button type="submit" disabled={loading}>
          {loading ? "Thinking…" : "Ask GitGenius"}
        </Button>
      </form>
      {error && <div className="text-sm text-red-600">{error}</div>}
      {answer && (
        <div className="space-y-2">
          <div className="font-medium">Answer</div>
          <div className="whitespace-pre-wrap text-sm bg-zinc-50 p-3 rounded border">
            {answer}
          </div>
        </div>
      )}
      {chunks && chunks.length > 0 && (
        <div className="space-y-2">
          <div className="font-medium">Context</div>
          <ul className="space-y-2 text-xs">
            {chunks.map((c, i) => (
              <li
                key={i}
                className="bg-zinc-50 p-2 rounded border max-h-40 overflow-auto"
              >
                {c.content}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
