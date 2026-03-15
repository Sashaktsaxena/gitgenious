import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { askRepo } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { owner, repo, question } = await req.json();
    if (!owner || !repo || !question) {
      return NextResponse.json(
        { error: "owner, repo, question are required" },
        { status: 400 },
      );
    }
    const answer = await askRepo(question, owner, repo);
    return NextResponse.json({ answer });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Unexpected error" },
      { status: 500 },
    );
  }
}
