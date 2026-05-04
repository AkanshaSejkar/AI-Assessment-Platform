// Mongoose model for the final graded result of a test session
// One Result document is created when POST /api/submit completes grading

import mongoose, { Schema, Document, Types } from "mongoose";

// Graded outcome for a single question (stored inline with the result)
export interface IQuestionResult {
  questionId: string;
  type: "mcq" | "short_answer";
  questionText: string; // stored so the results page doesn't need a separate Assessment lookup
  topic: string; // e.g. "Node.js" — used in the breakdown table
  candidateAnswer: string;
  isCorrect?: boolean; // MCQ only
  score: number; // 0-1 for MCQ, 0-10 for short answer
  maxScore: number; // 1 for MCQ, 10 for short answer
  feedback?: string; // GPT-4o narrative feedback — short answer only
  strengths?: string[]; // GPT-4o identified strong points
  gaps?: string[]; // GPT-4o identified missing points
  timeSpentSeconds: number;
}

// Aggregated proctoring flag counts stored on the result for quick display
export interface IProctoringFlags {
  totalFlags: number;
  noFaceCount: number;
  multipleFacesCount: number;
  tabSwitchCount: number;
  windowBlurCount: number;
  pasteCount: number;
  suspicionLevel: "low" | "medium" | "high"; // low<3, medium<8, high>=8 total flags
}

// Top-level Result document
export interface IResult extends Document {
  sessionId: Types.ObjectId; // ref to Session — unique constraint so we don't double-grade
  assessmentId: Types.ObjectId; // ref to Assessment — for future admin queries
  candidateInfo: { name: string; email: string }; // denormalised for easy display
  questionResults: IQuestionResult[];
  totalScore: number; // sum of all question scores
  maxScore: number; // maximum achievable total
  percentage: number; // (totalScore / maxScore) * 100, rounded to 1 decimal
  grade: string; // "A", "B", "C", "D", or "F"
  proctoringFlags: IProctoringFlags;
  gradedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionResultSchema = new Schema<IQuestionResult>(
  {
    questionId: { type: String, required: true },
    type: { type: String, enum: ["mcq", "short_answer"], required: true },
    questionText: { type: String, required: true },
    topic: { type: String, required: true },
    candidateAnswer: { type: String, default: "" },
    isCorrect: { type: Boolean },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    feedback: { type: String },
    strengths: [{ type: String }],
    gaps: [{ type: String }],
    timeSpentSeconds: { type: Number, default: 0 },
  },
  { _id: false }
);

const ProctoringFlagsSchema = new Schema<IProctoringFlags>(
  {
    totalFlags: { type: Number, default: 0 },
    noFaceCount: { type: Number, default: 0 },
    multipleFacesCount: { type: Number, default: 0 },
    tabSwitchCount: { type: Number, default: 0 },
    windowBlurCount: { type: Number, default: 0 },
    pasteCount: { type: Number, default: 0 },
    suspicionLevel: { type: String, enum: ["low", "medium", "high"], default: "low" },
  },
  { _id: false }
);

const ResultSchema = new Schema<IResult>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: "Session", required: true, unique: true },
    assessmentId: { type: Schema.Types.ObjectId, ref: "Assessment", required: true },
    candidateInfo: {
      name: { type: String, default: "" },
      email: { type: String, default: "" },
    },
    questionResults: [QuestionResultSchema],
    totalScore: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    percentage: { type: Number, required: true },
    grade: { type: String, required: true },
    proctoringFlags: { type: ProctoringFlagsSchema, required: true },
    gradedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Guard against model re-registration during Next.js hot-reload
export const Result =
  mongoose.models.Result ?? mongoose.model<IResult>("Result", ResultSchema);
