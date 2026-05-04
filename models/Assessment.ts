// Mongoose model for a generated assessment (set of questions linked to a resume upload)
// One Assessment is created per resume upload + question generation cycle

import mongoose, { Schema, Document } from "mongoose";

// Shape of a single question embedded in the Assessment document
export interface IQuestion {
  id: string; // e.g. "q1", "q2" — used to match answers
  type: "mcq" | "short_answer";
  text: string;
  options?: Map<string, string>; // MCQ only: { "A": "...", "B": "...", "C": "...", "D": "..." }
  correctOption?: string; // MCQ only: the correct letter — never sent to the browser
  rubric?: string; // short answer only: grading guide used by GPT-4o
  topic: string; // e.g. "React Hooks" — shown in results page
  difficulty: string;
  suggestedTimeSeconds: number; // default countdown timer duration for this question
}

// Mongoose sub-schema for an embedded question
const QuestionSchema = new Schema<IQuestion>(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ["mcq", "short_answer"], required: true },
    text: { type: String, required: true },
    options: { type: Map, of: String }, // Map preserves A/B/C/D key order
    correctOption: { type: String },
    rubric: { type: String },
    topic: { type: String, required: true },
    difficulty: { type: String },
    suggestedTimeSeconds: { type: Number, default: 90 },
  },
  { _id: false } // don't create a separate _id for embedded sub-documents
);

// Top-level Assessment document interface
export interface IAssessment extends Document {
  uploadId: string; // random UUID linking this assessment to the upload session
  candidateInfo: {
    name: string;
    email: string;
    skills: string[];
    jobRoles: string[];
    experienceYears: number;
  };
  extractedResumeText: string; // stored so graders can reference it later if needed
  questions: IQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

const AssessmentSchema = new Schema<IAssessment>(
  {
    uploadId: { type: String, required: true, index: true }, // indexed for fast lookup by upload session
    candidateInfo: {
      name: { type: String, default: "Unknown" },
      email: { type: String, default: "" },
      skills: [{ type: String }],
      jobRoles: [{ type: String }],
      experienceYears: { type: Number, default: 0 },
    },
    extractedResumeText: { type: String, required: true },
    questions: [QuestionSchema], // embedded array — no separate collection needed
  },
  { timestamps: true } // automatically adds createdAt and updatedAt fields
);

// Guard against model re-registration during Next.js hot-reload in development
export const Assessment =
  mongoose.models.Assessment ??
  mongoose.model<IAssessment>("Assessment", AssessmentSchema);
