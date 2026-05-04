// Displays the overall score, percentage, and letter grade at the top of the results page

import { AssessmentResult } from "@/types/result";
import { Trophy, AlertTriangle } from "lucide-react";

interface Props {
  result: AssessmentResult;
}

// Maps letter grade to a Tailwind color class for the grade badge
const GRADE_COLORS: Record<string, string> = {
  A: "text-green-700 bg-green-50 border-green-200",
  B: "text-blue-700 bg-blue-50 border-blue-200",
  C: "text-yellow-700 bg-yellow-50 border-yellow-200",
  D: "text-orange-700 bg-orange-50 border-orange-200",
  F: "text-red-700 bg-red-50 border-red-200",
};

export function ScoreCard({ result }: Props) {
  const { percentage, grade, totalScore, maxScore, proctoringFlags, candidateInfo } = result;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
      <Trophy className="w-12 h-12 text-yellow-400 mx-auto mb-4" />

      {/* Candidate name */}
      <h2 className="text-xl font-semibold text-gray-900 mb-1">{candidateInfo.name}</h2>
      <p className="text-sm text-gray-500 mb-6">{candidateInfo.email}</p>

      {/* Percentage score — the dominant visual element */}
      <div className="text-6xl font-bold text-gray-900 mb-2">{percentage}%</div>
      <p className="text-sm text-gray-500 mb-4">
        {totalScore} / {maxScore} points
      </p>

      {/* Letter grade badge */}
      <span
        className={`inline-block text-3xl font-bold border-2 rounded-2xl px-6 py-2 mb-6 ${GRADE_COLORS[grade] ?? GRADE_COLORS["F"]}`}
      >
        Grade: {grade}
      </span>

      {/* Proctoring summary — highlighted if suspicion is not low */}
      {proctoringFlags.totalFlags > 0 && (
        <div
          className={`flex items-center justify-center gap-2 text-sm rounded-xl px-4 py-2 mt-2
            ${proctoringFlags.suspicionLevel === "high"
              ? "bg-red-50 text-red-700 border border-red-200"
              : proctoringFlags.suspicionLevel === "medium"
              ? "bg-amber-50 text-amber-700 border border-amber-200"
              : "bg-gray-50 text-gray-600 border border-gray-200"}`}
        >
          <AlertTriangle className="w-4 h-4" />
          {proctoringFlags.totalFlags} proctoring flag{proctoringFlags.totalFlags !== 1 ? "s" : ""} — suspicion level:{" "}
          <strong className="ml-1 capitalize">{proctoringFlags.suspicionLevel}</strong>
        </div>
      )}
    </div>
  );
}
