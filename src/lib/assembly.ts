import { AssemblyAI } from "assemblyai";

const client = new AssemblyAI({ apiKey: process.env.ASSEMBLYAI_API_KEY ?? "" });

export async function transcribeUrl(url: string) {
  const transcript = await client.transcripts.create({ audio_url: url });
  // Poll until completed (simplified: return initial object)
  return transcript;
}
