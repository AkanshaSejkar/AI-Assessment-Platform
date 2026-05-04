// Types for the graded result returned after a candidate submits

import { ProctoringFlags } from "./proctoring";

// Graded outcome for a single question
export interface QuestionResult {
  questionId: string;
  type: "mcq" | "short_answer";
  questionText: string; // included so results page can render without separate DB lookup
  topic: string;
  candidateAnswer: string; // what the candidate submitted
  isCorrect?: boolean; // MCQ only — true/false comparison against correctOption
  score: number; // 0-1 for MCQ (binary), 0-10 for short answer (GPT-4o rubric)
  maxScore: number; // 1 for MCQ, 10 for short answer
  feedback?: string; // GPT-4o explanation — only for short answer questions
  strengths?: string[]; // GPT-4o identified strong points
  gaps?: string[]; // GPT-4o identified missing points
  timeSpentSeconds: number; // how long candidate spent on this question
}

// Full result document returned by GET /api/results/[id]
export interface AssessmentResult {
  sessionId: string;
  candidateInfo: {
    name: string;
    email: string;
  };
  questionResults: QuestionResult[];
  totalScore: number; // sum of all question scores
  maxScore: number; // max possible total
  percentage: number; // (totalScore / maxScore) * 100, rounded
  grade: string; // "A", "B", "C", "D", or "F"
  proctoringFlags: ProctoringFlags;
  gradedAt: string; // ISO date string
}
