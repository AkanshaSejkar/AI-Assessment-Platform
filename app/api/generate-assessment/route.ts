// API Route: POST /api/generate-assessment
// Receives resume text + candidate info, calls GPT-4o to generate tailored questions,
// saves an Assessment + Session to the file store, and returns the sessionId

import { NextResponse } from "next/server";
import { generateQuestions } from "@/lib/question-generator";
import { createAssessment, createSession } from "@/lib/store";
import { CandidateInfo } from "@/types/assessment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // Destructure the payload sent from the upload page after resume parsing completes
    const body = await request.json();
    const { uploadId, extractedText, candidateInfo } = body as {
      uploadId: string;
      extractedText: string;
      candidateInfo: CandidateInfo;
    };

    // Basic input validation — all three fields are required
    if (!uploadId || !extractedText || !candidateInfo) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    // Call GPT-4o to generate 10-15 tailored questions based on the resume
    const questions = await generateQuestions(extractedText, candidateInfo);

    if (questions.length === 0) {
      return NextResponse.json(
        { error: "Could not generate assessment questions. Please try again." },
        { status: 500 }
      );
    }

    // Persist the assessment (questions + candidate context) to the file store
    const assessment = createAssessment({
      uploadId,
      candidateInfo: {
        name: candidateInfo.name,
        email: candidateInfo.email,
        skills: candidateInfo.skills,
        jobRoles: candidateInfo.jobRoles,
        experienceYears: candidateInfo.experienceYears,
      },
      extractedResumeText: extractedText,
      questions, // includes MCQ options and short-answer rubrics
    });

    // Create a session to track the candidate's answers and proctoring events
    const session = createSession({
      assessmentId: assessment._id,
      status: "pending", // updated to "in_progress" when the candidate opens the test page
      answers: [],
      proctoringLog: [],
    });

    // Return the session ID — the browser navigates to /assessment/[sessionId]
    return NextResponse.json({
      sessionId: session._id,
      questionCount: questions.length,
    });
  } catch (error) {
    console.error("[generate-assessment] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate assessment. Please try again." },
      { status: 500 }
    );
  }
}
