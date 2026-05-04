"use client";

// Textarea for short-answer and essay questions
// Intercepts paste events so the proctoring system can log copy-paste activity

import { useRef } from "react";
import { ProctoringEvent } from "@/types/proctoring";

interface Props {
  questionId: string;
  value: string;
  onChange: (text: string) => void;
  onProctoringEvent: (event: ProctoringEvent) => void; // bubble paste events up to ProctoringWrapper
  disabled?: boolean;
  placeholder?: string;
}

export function EssayTextarea({
  questionId,
  value,
  onChange,
  onProctoringEvent,
  disabled,
  placeholder = "Type your answer here...",
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Intercept paste events — log them without blocking the paste itself
  // Blocking would be too aggressive; logging lets admins review the result report
  const handlePaste = () => {
    // Log the proctoring event with the current question context — paste itself is allowed through
    onProctoringEvent({
      type: "PASTE_DETECTED",
      timestamp: Date.now(),
      questionId,
      details: `Paste detected in question ${questionId}`,
    });
    // Allow the paste to proceed — we log but don't block
  };

  return (
    <div className="mt-4">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)} // stream changes to parent state
        onPaste={handlePaste}
        disabled={disabled}
        placeholder={placeholder}
        rows={8}
        className={`w-full px-4 py-3 border-2 rounded-lg text-sm text-gray-800 resize-none
          focus:outline-none focus:border-blue-500 transition-colors leading-relaxed
          ${disabled ? "bg-gray-50 cursor-not-allowed opacity-70" : "bg-white border-gray-200"}`}
      />
      {/* Word count indicator — helps candidate gauge answer length */}
      <p className="text-xs text-gray-400 text-right mt-1">
        {value.trim().split(/\s+/).filter(Boolean).length} words
      </p>
    </div>
  );
}
