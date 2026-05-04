// Results page — final step of the assessment flow
// Server component: fetches the graded result from the file store and renders the report

import { notFound } from "next/navigation";
import { findResultBySessionId } from "@/lib/store";
import { ScoreCard } from "@/components/results/ScoreCard";
import { QuestionBreakdown } from "@/components/results/QuestionBreakdown";
import { ProctoringReport } from "@/components/results/ProctoringReport";
import { PrintButton } from "@/components/results/PrintButton";
import { AssessmentResult } from "@/types/result";
import { ProctoringFlags } from "@/types/proctoring";

interface Props {
  params: { sessionId: string }; // dynamic [sessionId] URL segment
}

export default async function ResultsPage({ params }: Props) {
  const { sessionId } = params;

  // Look up the graded result by sessionId from the file store
  const rawResult = findResultBySessionId(sessionId);

  if (!rawResult) notFound(); // result doesn't exist yet — candidate may not have submitted

  // Map the stored result to the AssessmentResult type used by result components
  const result: AssessmentResult = {
    sessionId: rawResult.sessionId,
    candidateInfo: rawResult.candidateInfo,
    questionResults: rawResult.questionResults as AssessmentResult["questionResults"],
    totalScore: rawResult.totalScore,
    maxScore: rawResult.maxScore,
    percentage: rawResult.percentage,
    grade: rawResult.grade,
    proctoringFlags: rawResult.proctoringFlags as ProctoringFlags,
    gradedAt: rawResult.gradedAt,
  };

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Page header with print button */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Assessment Results</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Graded on{" "}
              {new Date(result.gradedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          {/* PrintButton is a client component — onClick cannot live in a server component */}
          <PrintButton />
        </div>

        {/* Overall score, letter grade, and candidate name */}
        <ScoreCard result={result} />

        {/* Per-question scores, AI feedback, strengths, and gaps */}
        <QuestionBreakdown questionResults={result.questionResults} />

        {/* Proctoring flag counts and suspicion level */}
        <ProctoringReport flags={result.proctoringFlags} />

        <p className="text-center text-xs text-gray-400 pb-6">
          This assessment was generated and graded by AI · Results are for reference only
        </p>
      </div>
    </main>
  );
}
