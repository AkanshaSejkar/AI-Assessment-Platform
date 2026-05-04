// API Route: POST /api/submit
// Receives candidate answers + proctoring log, grades everything, saves the Result,
// and returns the sessionId (used as the results page URL parameter)

import { NextResponse } from "next/server";
import { gradeAllAnswers, calculateGrade } from "@/lib/grader";
import {
  findSessionById,
  findAssessmentById,
  createResult,
  updateSession,
} from "@/lib/store";
import { Answer, CandidateInfo, Question } from "@/types/assessment";
import { ProctoringEvent, ProctoringFlags } from "@/types/proctoring";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Aggregates raw proctoring events into summary counts and a suspicion level
function computeProctoringFlags(events: ProctoringEvent[]): ProctoringFlags {
  const counts = {
    noFaceCount: 0,
    multipleFacesCount: 0,
    tabSwitchCount: 0,
    windowBlurCount: 0,
    pasteCount: 0,
  };

  // Tally each event type from the raw log
  for (const event of events) {
    if (event.type === "NO_FACE") counts.noFaceCount++;
    else if (event.type === "MULTIPLE_FACES") counts.multipleFacesCount++;
    else if (event.type === "TAB_SWITCH") counts.tabSwitchCount++;
    else if (event.type === "WINDOW_BLUR") counts.windowBlurCount++;
    else if (event.type === "PASTE_DETECTED") counts.pasteCount++;
  }

  const totalFlags = Object.values(counts).reduce((sum, n) => sum + n, 0);

  // Suspicion tiers: low < 3 flags, medium < 8, high >= 8
  const suspicionLevel: "low" | "medium" | "high" =
    totalFlags >= 8 ? "high" : totalFlags >= 3 ? "medium" : "low";

  return { totalFlags, ...counts, suspicionLevel };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sessionId, answers, proctoringLog } = body as {
      sessionId: string;
      answers: Answer[];
      proctoringLog: ProctoringEvent[];
    };

    if (!sessionId || !answers) {
      return NextResponse.json({ error: "Missing sessionId or answers." }, { status: 400 });
    }

    // Load the session from the file store
    const session = findSessionById(sessionId);
    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    // Prevent double-submission — if already graded, return the existing result ID
    if (session.status === "completed") {
      return NextResponse.json({ resultId: sessionId });
    }

    // Load the assessment to access the original questions (correctOption, rubrics)
    const assessment = findAssessmentById(session.assessmentId);
    if (!assessment) {
      return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
    }

    // Grade all answers — MCQ instantly, short answers via parallel GPT-4o calls
    const questionResults = await gradeAllAnswers(
      assessment.questions as unknown as Question[],
      answers,
      assessment.candidateInfo as unknown as CandidateInfo
    );

    // Compute aggregate scores
    const totalScore = questionResults.reduce((sum, r) => sum + r.score, 0);
    const maxScore = questionResults.reduce((sum, r) => sum + r.maxScore, 0);
    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : 0;
    const grade = calculateGrade(percentage);

    // Aggregate proctoring events into summary flag counts
    const proctoringFlags = computeProctoringFlags(proctoringLog ?? []);

    // Save the graded result to the file store
    createResult({
      sessionId,
      assessmentId: assessment._id,
      candidateInfo: {
        name: assessment.candidateInfo.name,
        email: assessment.candidateInfo.email,
      },
      questionResults,
      totalScore,
      maxScore,
      percentage,
      grade,
      proctoringFlags,
      gradedAt: new Date().toISOString(),
    });

    // Update the session with submitted answers, proctoring log, and completion status
    updateSession(sessionId, {
      answers,
      proctoringLog,
      status: "completed",
      submittedAt: new Date().toISOString(),
    });

    return NextResponse.json({ resultId: sessionId });
  } catch (error) {
    console.error("[submit] Error:", error);
    return NextResponse.json(
      { error: "Submission failed. Please try again." },
      { status: 500 }
    );
  }
}
