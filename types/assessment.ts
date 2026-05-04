// All shared TypeScript types for questions, answers, and candidate data

export type QuestionType = "mcq" | "short_answer"; // two supported question formats

export type DifficultyLevel = "beginner" | "intermediate" | "advanced"; // maps to candidate experience

// A single question produced by GPT-4o from the resume
export interface Question {
  id: string; // unique ID like "q1", "q2"
  type: QuestionType;
  text: string; // the question text shown to the candidate
  // MCQ-only: four answer choices keyed by letter
  options?: Record<"A" | "B" | "C" | "D", string>;
  correctOption?: "A" | "B" | "C" | "D"; // hidden from candidate, used for auto-grading
  rubric?: string; // short-answer only: grading guide sent to GPT-4o
  topic: string; // e.g. "React Hooks" — shown in results breakdown
  difficulty: DifficultyLevel;
  suggestedTimeSeconds: number; // used to set the per-question countdown timer
}

// Parsed fields extracted from the candidate's resume by GPT-4o-mini
export interface CandidateInfo {
  name: string;
  email: string;
  phone?: string;
  skills: string[]; // e.g. ["React", "TypeScript", "Node.js"]
  jobRoles: string[]; // e.g. ["Frontend Engineer", "Full Stack Developer"]
  experienceYears: number; // total years of experience, used to calibrate question difficulty
  educationLevel?: string; // e.g. "Bachelor's"
  currentRole?: string; // most recent job title + company
  summary?: string; // one-sentence profile summary
}

// A single answer submitted by the candidate for one question
export interface Answer {
  questionId: string; // matches Question.id
  type: QuestionType;
  value: string; // selected letter (MCQ) or typed text (short answer)
  timeSpentSeconds: number; // derived from openedAt / submittedAt
  openedAt: number; // Unix ms timestamp when candidate first viewed this question
  submittedAt: number; // Unix ms timestamp when candidate moved away or submitted
}
