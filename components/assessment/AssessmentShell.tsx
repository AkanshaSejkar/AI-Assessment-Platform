"use client";

// Main client-side shell for the test-taking experience
// Manages: answer state, question navigation, time tracking, proctoring log, localStorage backup, and submission

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Question, Answer } from "@/types/assessment";
import { ProctoringEvent } from "@/types/proctoring";
import { QuestionCard } from "./QuestionCard";
import { QuestionNav } from "./QuestionNav";
import { ProctoringWrapper } from "@/components/proctoring/ProctoringWrapper";
import { ChevronLeft, ChevronRight, Send, Loader2 } from "lucide-react";

interface Props {
  sessionId: string;
  questions: Question[]; // pre-fetched from the server component
}

export function AssessmentShell({ sessionId, questions }: Props) {
  const router = useRouter();

  // Map of questionId → answer string for all questions
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    // Restore answers from localStorage if the candidate refreshed mid-test
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`assessment_${sessionId}`);
      if (saved) return JSON.parse(saved);
    }
    return {};
  });

  const [activeIndex, setActiveIndex] = useState(0); // 0-based index of the currently visible question
  const [proctoringLog, setProctoringLog] = useState<ProctoringEvent[]>([]); // running list of all flagged events
  const [isSubmitting, setIsSubmitting] = useState(false); // true while POST /api/submit is in flight
  const [isTestActive, setIsTestActive] = useState(true); // set to false after submission to stop proctoring

  // Tracks when the current question was opened — used to compute timeSpentSeconds
  const questionOpenedAtRef = useRef<Record<string, number>>({
    [questions[0]?.id]: Date.now(),
  });

  const activeQuestion = questions[activeIndex]; // shortcut to the currently visible question

  // Auto-save answers to localStorage every 3 seconds to prevent data loss on crash
  useEffect(() => {
    const save = setInterval(() => {
      localStorage.setItem(`assessment_${sessionId}`, JSON.stringify(answers));
    }, 3000);
    return () => clearInterval(save); // clear interval on unmount
  }, [answers, sessionId]);

  // Update the answer for the active question
  const handleAnswer = useCallback(
    (value: string) => {
      setAnswers((prev) => ({ ...prev, [activeQuestion.id]: value }));
    },
    [activeQuestion.id]
  );

  // Collect a proctoring event from any child component
  const handleProctoringEvent = useCallback((event: ProctoringEvent) => {
    setProctoringLog((prev) => [...prev, event]);
  }, []);

  // Navigate to a different question and record the time spent on the previous one
  const navigateTo = useCallback(
    (newIndex: number) => {
      if (newIndex < 0 || newIndex >= questions.length) return;

      const now = Date.now();
      const currentId = questions[activeIndex].id;
      const openedAt = questionOpenedAtRef.current[currentId] ?? now;

      // Record how long the candidate spent on the current question
      questionOpenedAtRef.current[questions[newIndex].id] = now;

      setAnswers((prev) => {
        // Keep the existing answer but update the timing via the answerMap built at submit time
        return prev; // timing is computed separately during buildAnswerArray
      });

      // Store spent time as a side-channel for buildAnswerArray to pick up
      questionOpenedAtRef.current[`${currentId}_spent`] = Math.floor((now - openedAt) / 1000);

      setActiveIndex(newIndex);
    },
    [activeIndex, questions]
  );

  // Converts the answers state map into the Answer[] array expected by POST /api/submit
  const buildAnswerArray = useCallback((): Answer[] => {
    return questions.map((q) => ({
      questionId: q.id,
      type: q.type,
      value: answers[q.id] ?? "",
      timeSpentSeconds: (questionOpenedAtRef.current[`${q.id}_spent`] as number) ?? 0,
      openedAt: questionOpenedAtRef.current[q.id] ?? 0,
      submittedAt: Date.now(),
    }));
  }, [questions, answers]);

  // Submits all answers and the proctoring log to POST /api/submit
  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    if (!window.confirm("Are you sure you want to submit? You cannot change your answers after submission.")) return;

    setIsSubmitting(true);
    setIsTestActive(false); // stops proctoring

    // Record final time spent on the last active question
    const now = Date.now();
    const currentId = questions[activeIndex].id;
    questionOpenedAtRef.current[`${currentId}_spent`] = Math.floor(
      (now - (questionOpenedAtRef.current[currentId] ?? now)) / 1000
    );

    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          answers: buildAnswerArray(), // build the final answer array
          proctoringLog,
        }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error ?? "Submission failed");

      // Clean up the localStorage backup now that submission succeeded
      localStorage.removeItem(`assessment_${sessionId}`);

      // Navigate to the results page
      router.push(`/results/${data.resultId}`);
    } catch {
      // error details are not needed — just show a generic retry message
      alert("Submission failed. Please try again.");
      setIsSubmitting(false);
      setIsTestActive(true); // re-enable proctoring if submission failed
    }
  }, [isSubmitting, sessionId, buildAnswerArray, proctoringLog, activeIndex, questions, router]);

  // Set of answered question IDs — used by QuestionNav to colour dots
  const answeredIds = new Set(
    Object.entries(answers)
      .filter(([, v]) => v.trim().length > 0) // only count non-empty answers
      .map(([id]) => id)
  );

  return (
    <ProctoringWrapper
      activeQuestionId={activeQuestion?.id ?? ""}
      isActive={isTestActive}
      onEventLogged={handleProctoringEvent}
    >
      <div className="max-w-3xl mx-auto px-4 pb-24">
        {/* Progress bar showing how many questions have been answered */}
        <div className="w-full bg-gray-100 rounded-full h-1.5 mb-6">
          <div
            className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${(answeredIds.size / questions.length) * 100}%` }}
          />
        </div>

        {/* Render the active question */}
        {activeQuestion && (
          <QuestionCard
            question={activeQuestion}
            index={activeIndex + 1}
            total={questions.length}
            answer={answers[activeQuestion.id] ?? ""}
            onAnswer={handleAnswer}
            onProctoringEvent={handleProctoringEvent}
            disabled={isSubmitting}
          />
        )}

        {/* Previous / Next navigation buttons */}
        <div className="flex justify-between items-center mt-6">
          <button
            onClick={() => navigateTo(activeIndex - 1)}
            disabled={activeIndex === 0 || isSubmitting}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {activeIndex < questions.length - 1 ? (
            <button
              onClick={() => navigateTo(activeIndex + 1)}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-40"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            // Show Submit on the last question
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-40"
            >
              {isSubmitting ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
              ) : (
                <><Send className="w-4 h-4" /> Submit Test</>
              )}
            </button>
          )}
        </div>

        {/* Question navigation dots */}
        <QuestionNav
          total={questions.length}
          activeIndex={activeIndex}
          answeredIds={answeredIds}
          questionIds={questions.map((q) => q.id)}
          onNavigate={navigateTo}
        />

        {/* Floating Submit button always visible at the bottom */}
        {activeIndex < questions.length - 1 && (
          <div className="fixed bottom-6 right-6">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-green-600 text-white text-sm font-semibold shadow-lg hover:bg-green-700 disabled:opacity-40"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Submit Test
            </button>
          </div>
        )}
      </div>
    </ProctoringWrapper>
  );
}
