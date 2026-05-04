// Per-question score breakdown table shown on the results page
// Shows topic, question type, score, time spent, and GPT-4o feedback for short answers

import { QuestionResult } from "@/types/result";
import { CheckCircle, XCircle, Clock, MessageSquare } from "lucide-react";

interface Props {
  questionResults: QuestionResult[];
}

export function QuestionBreakdown({ questionResults }: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Question Breakdown</h3>

      <div className="space-y-4">
        {questionResults.map((qr, i) => {
          // Calculate the score as a percentage of the max for this question
          const scorePercent = Math.round((qr.score / qr.maxScore) * 100);

          return (
            <div
              key={qr.questionId}
              className="border border-gray-100 rounded-xl p-4 hover:bg-gray-50 transition-colors"
            >
              {/* Question header row */}
              <div className="flex items-start justify-between gap-4 mb-2">
                <div className="flex-1">
                  {/* Question number + topic badge */}
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-gray-400">Q{i + 1}</span>
                    <span className="text-xs bg-indigo-50 text-indigo-700 rounded-full px-2 py-0.5">
                      {qr.topic}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5 capitalize">
                      {qr.type.replace("_", " ")}
                    </span>
                  </div>
                  {/* Truncated question text */}
                  <p className="text-sm text-gray-700 line-clamp-2">{qr.questionText}</p>
                </div>

                {/* Score badge */}
                <div className="flex-shrink-0 text-right">
                  <div className="flex items-center gap-1">
                    {/* Tick / cross icon for MCQ; score fraction for short answer */}
                    {qr.type === "mcq" ? (
                      qr.isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400" />
                      )
                    ) : (
                      <span
                        className={`text-sm font-bold ${
                          scorePercent >= 70
                            ? "text-green-600"
                            : scorePercent >= 40
                            ? "text-yellow-600"
                            : "text-red-500"
                        }`}
                      >
                        {qr.score}/{qr.maxScore}
                      </span>
                    )}
                  </div>
                  {/* Time spent */}
                  <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                    <Clock className="w-3 h-3" />
                    {qr.timeSpentSeconds}s
                  </div>
                </div>
              </div>

              {/* Candidate's answer */}
              <div className="mt-2 text-xs bg-gray-50 rounded-lg px-3 py-2 text-gray-600">
                <span className="font-medium text-gray-500">Your answer: </span>
                {qr.candidateAnswer || <em className="text-gray-400">No answer provided</em>}
              </div>

              {/* GPT-4o feedback for short answer questions */}
              {qr.feedback && (
                <div className="mt-3 flex gap-2 text-xs text-gray-600 bg-blue-50 rounded-lg px-3 py-2">
                  <MessageSquare className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <p>{qr.feedback}</p>
                </div>
              )}

              {/* GPT-4o strengths and gaps for short answers */}
              {(qr.strengths?.length || qr.gaps?.length) && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {qr.strengths && qr.strengths.length > 0 && (
                    <div className="text-xs">
                      <p className="font-medium text-green-700 mb-1">Strengths</p>
                      <ul className="space-y-0.5">
                        {qr.strengths.map((s, j) => (
                          <li key={j} className="text-green-600 flex gap-1">
                            <span>✓</span> {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {qr.gaps && qr.gaps.length > 0 && (
                    <div className="text-xs">
                      <p className="font-medium text-red-600 mb-1">Gaps</p>
                      <ul className="space-y-0.5">
                        {qr.gaps.map((g, j) => (
                          <li key={j} className="text-red-500 flex gap-1">
                            <span>✗</span> {g}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
