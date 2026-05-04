// Assessment page — step 3 of the assessment flow
// Server component: fetches the session + questions from the file store, then renders the client shell

import { notFound, redirect } from "next/navigation";
import { findSessionById, findAssessmentById, updateSession, StoredQuestion } from "@/lib/store";
import { AssessmentShell } from "@/components/assessment/AssessmentShell";
import { Question } from "@/types/assessment";

interface Props {
  params: { sessionId: string }; // comes from the dynamic [sessionId] URL segment
}

export default async function AssessmentPage({ params }: Props) {
  const { sessionId } = params;

  // Load the session to check its status and get the assessmentId
  const session = findSessionById(sessionId);

  if (!session) notFound(); // invalid or expired session ID

  // Redirect completed sessions to their results — prevents re-taking the test
  if (session.status === "completed") {
    redirect(`/results/${sessionId}`);
  }

  // Load the assessment to retrieve the question list
  const assessment = findAssessmentById(session.assessmentId);

  if (!assessment) notFound();

  // Mark the session as "in_progress" when the candidate first opens the test page
  if (session.status === "pending") {
    updateSession(sessionId, {
      status: "in_progress",
      startedAt: new Date().toISOString(),
    });
  }

  // Map stored questions to the Question interface used by client components
  // correctOption and rubric are intentionally excluded — must never be sent to the browser
  const questions: Question[] = assessment.questions.map((q: StoredQuestion) => ({
    id: q.id,
    type: q.type as "mcq" | "short_answer",
    text: q.text,
    options: q.options, // already a plain object in the file store (no Mongoose Map conversion needed)
    // correctOption intentionally omitted — candidates must not see the answer
    // rubric intentionally omitted — candidates must not see the grading guide
    topic: q.topic,
    difficulty: q.difficulty as "beginner" | "intermediate" | "advanced",
    suggestedTimeSeconds: q.suggestedTimeSeconds ?? 90,
  }));

  return (
    <main className="min-h-screen bg-gray-50 pt-6">
      {/* Page header with question count */}
      <div className="max-w-3xl mx-auto px-4 mb-6">
        <h1 className="text-xl font-bold text-gray-900">Technical Assessment</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {questions.length} questions · Answer all and click Submit when ready
        </p>
      </div>

      {/* AssessmentShell handles all client-side interactivity */}
      <AssessmentShell sessionId={sessionId} questions={questions} />
    </main>
  );
}
