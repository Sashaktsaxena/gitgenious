"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Meeting = {
  id: string;
  title: string;
  transcript: string; // JSON string of AssemblyAI Transcript object
  summary?: string | null;
  createdAt: string;
};

type TranscriptData = {
  text?: string | null;
  status?: string;
  error?: string | null;
};

function parseTranscript(raw: string): string {
  try {
    const t = JSON.parse(raw) as TranscriptData;
    return t.text ?? t.error ?? "No transcript text available.";
  } catch {
    return raw;
  }
}

export function MeetingDialog({
  projectId,
  autoOpen = false,
  hideTrigger = false,
  embedded = false,
}: {
  projectId: string;
  autoOpen?: boolean;
  hideTrigger?: boolean;
  embedded?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selected, setSelected] = useState<Meeting | null>(null);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMeetings, setLoadingMeetings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  // Load past meetings when dialog opens
  useEffect(() => {
    if (!open) return;
    setLoadingMeetings(true);
    fetch(`/api/projects/${projectId}/meetings`)
      .then((r) => r.json())
      .then((data: Meeting[]) => setMeetings(data))
      .catch(() => {})
      .finally(() => setLoadingMeetings(false));
  }, [open, projectId]);

  // Focus URL input after open animation
  useEffect(() => {
    if (open) {
      setTimeout(() => urlInputRef.current?.focus(), 50);
    }
  }, [open]);

  // Optional direct-open mode (used by /meetings route)
  useEffect(() => {
    if (autoOpen) {
      setOpen(true);
    }
  }, [autoOpen]);

  const isOpen = embedded ? true : open;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedUrl = url.trim();
    const trimmedTitle = title.trim() || "Untitled meeting";
    if (!trimmedUrl) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/meetings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioUrl: trimmedUrl, title: trimmedTitle }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? `Server error ${res.status}`);
      }
      const newMeeting: Meeting = await res.json();
      setMeetings((prev) => [newMeeting, ...prev]);
      setSelected(newMeeting);
      setUrl("");
      setTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function close() {
    setOpen(false);
    setSelected(null);
    setError(null);
  }

  return (
    <>
      {!hideTrigger && !embedded ? (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Meetings
        </Button>
      ) : null}

      {/* Backdrop */}
      {!embedded && isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={close}
        />
      )}

      {/* Slide-in panel */}
      <div
        className={
          embedded
            ? "relative flex h-[calc(100dvh-11rem)] w-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
            : `fixed top-0 right-0 z-50 flex h-dvh w-screen flex-col bg-white shadow-2xl transition-transform duration-300 sm:max-w-xl ${
                isOpen ? "translate-x-0" : "translate-x-full"
              }`
        }
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-lg font-semibold">Meetings</h2>
          {!embedded ? (
            <button
              onClick={close}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              aria-label="Close"
            >
              ✕
            </button>
          ) : null}
        </div>

        {/* Transcript detail view */}
        {selected ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b px-5 py-3">
              <button
                onClick={() => setSelected(null)}
                className="text-sm text-zinc-500 hover:text-zinc-900"
              >
                ← Back
              </button>
              <span className="truncate text-sm font-medium">{selected.title}</span>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {selected.summary ? (
                <div className="mb-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Gemini Summary
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-800">
                    {selected.summary}
                  </p>
                </div>
              ) : null}
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-800">
                {parseTranscript(selected.transcript)}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Submit new meeting */}
            <form onSubmit={handleSubmit} className="space-y-3 border-b px-5 py-4">
              <p className="text-sm text-zinc-500">
                Paste a publicly accessible audio/video URL to transcribe a meeting.
              </p>
              <Input
                ref={urlInputRef}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/meeting.mp3"
                type="url"
                required
                disabled={loading}
              />
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Meeting title (optional)"
                disabled={loading}
              />
              {error && (
                <p className="text-sm text-red-500">{error}</p>
              )}
              <Button type="submit" disabled={loading || !url.trim()} className="w-full">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Transcribing…
                  </span>
                ) : (
                  "Transcribe Meeting"
                )}
              </Button>
              {loading && (
                <p className="text-xs text-zinc-400">
                  This may take a few minutes for long recordings.
                </p>
              )}
            </form>

            {/* Past meetings list */}
            <div className="flex-1 overflow-y-auto">
              <div className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Past meetings
              </div>
              {loadingMeetings ? (
                <div className="px-5 py-4 text-sm text-zinc-400">Loading…</div>
              ) : meetings.length === 0 ? (
                <div className="px-5 py-4 text-sm text-zinc-400">
                  No meetings yet. Paste a URL above to get started.
                </div>
              ) : (
                <ul className="divide-y">
                  {meetings.map((m) => (
                    <li key={m.id}>
                      <button
                        className="w-full px-5 py-3 text-left hover:bg-zinc-50"
                        onClick={() => setSelected(m)}
                      >
                        <div className="text-sm font-medium truncate">{m.title}</div>
                        {m.summary ? (
                          <div className="mt-1 line-clamp-2 text-xs text-zinc-500">
                            {m.summary}
                          </div>
                        ) : null}
                        <div className="text-xs text-zinc-400">
                          {new Date(m.createdAt).toLocaleString()}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
