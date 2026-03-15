import { AssemblyAI } from "assemblyai";

const client = new AssemblyAI({ apiKey: process.env.ASSEMBLYAI_API_KEY ?? "" });

/**
 * Submits the publicly reachable audio/video URL to AssemblyAI and blocks
 * until the transcript is complete (or fails). Uses the SDK's built-in
 * polling so we never return a "queued" or "processing" object.
 */
export async function transcribeUrl(url: string) {
  if (!process.env.ASSEMBLYAI_API_KEY) {
    throw new Error("ASSEMBLYAI_API_KEY is not configured.");
  }

  const transcript = await client.transcripts.transcribe({
    audio: url,
    language_detection: true,
    speech_models: ["universal-3-pro", "universal-2"],
  });
  if (transcript.status === "error") {
    throw new Error(transcript.error ?? "AssemblyAI transcription failed");
  }
  return transcript;
}
