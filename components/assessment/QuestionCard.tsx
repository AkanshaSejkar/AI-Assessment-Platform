"use client";

// Renders a single assessment question — delegates to MCQOptions or EssayTextarea
// based on the question type

import { Question } from "@/types/assessment";
import { ProctoringEvent } from "@/types/proctoring";
import { MCQOptions } from "./MCQOptions";
import { EssayTextarea } from "./EssayTextarea";
import { CountdownTimer } from "./CountdownTimer";
import { BookOpen } from "lucide-react";

interface Props {
  question: Question;
  index: number; // 1-based display number
  total: number; // total question count shown in the header
  answer: string; // current answer value for this question
  onAnswer: (value: string) => void; // updates the parent's answer map
  onProctoringEvent: (event: ProctoringEvent) => void;
  disabled?: boolean;
}

export function QuestionCard({
  question,
  index,
  total,
  answer,
  onAnswer,
  onProctoringEvent,
  disabled,
}: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Question header: progress, timer, and topic badge */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {/* Shows current question number out of total */}
          <span className="text-sm font-medium text-gray-500">
            Question {index} of {total}
          </span>
          {/* Topic badge — e.g. "React Hooks" */}
          <span className="flex items-center gap-1 text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full px-2.5 py-0.5">
            <BookOpen className="w-3 h-3" />
            {question.topic}
          </span>
        </div>
        {/* Countdown timer — resets when the question ID changes */}
        <CountdownTimer
          initialSeconds={question.suggestedTimeSeconds}
          resetKey={question.id} // triggers timer reset on question navigation
        />
      </div>

      {/* Difficulty badge */}
      <span
        className={`inline-block text-xs font-medium rounded-full px-2.5 py-0.5 mb-3
          ${question.difficulty === "advanced"
            ? "bg-red-50 text-red-700"
            : question.difficulty === "intermediate"
            ? "bg-yellow-50 text-yellow-700"
            : "bg-green-50 text-green-700"}`}
      >
        {question.difficulty}
      </span>

      {/* The question text itself */}
      <h2 className="text-base font-medium text-gray-900 leading-relaxed mb-2">
        {question.text}
      </h2>

      {/* Render input based on question type */}
      {question.type === "mcq" && question.options ? (
        <MCQOptions
          options={Object.fromEntries(
            Object.entries(question.options) // Mongoose Map → plain object
          )}
          selected={answer}
          onChange={onAnswer}
          disabled={disabled}
        />
      ) : (
        <EssayTextarea
          questionId={question.id}
          value={answer}
          onChange={onAnswer}
          onProctoringEvent={onProctoringEvent}
          disabled={disabled}
        />
      )}
    </div>
  );
}
