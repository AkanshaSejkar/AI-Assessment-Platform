// API Route: GET /api/results/[id]
// Fetches the graded result for a session by its sessionId

import { NextResponse } from "next/server";
import { findResultBySessionId } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params; // the sessionId passed in the URL

    if (!id) {
      return NextResponse.json({ error: "Missing result ID." }, { status: 400 });
    }

    // Look up the result by its sessionId (not the result's own _id)
    const result = findResultBySessionId(id);

    if (!result) {
      // Result may not exist yet if the candidate hasn't submitted yet
      return NextResponse.json({ error: "Result not found." }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("[results] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch results." },
      { status: 500 }
    );
  }
}
