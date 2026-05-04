// Mongoose model for a candidate's test session
// One Session is created when a candidate begins a test and updated as they answer and submit

import mongoose, { Schema, Document, Types } from "mongoose";

// A single answer submitted by the candidate for one question
export interface IAnswer {
  questionId: string; // matches IQuestion.id
  type: "mcq" | "short_answer";
  value: string; // selected letter (MCQ) or written text (short answer)
  timeSpentSeconds: number; // calculated from openedAt / submittedAt
  openedAt: number; // Unix ms when candidate first viewed this question
  submittedAt: number; // Unix ms when candidate moved to next question or submitted
}

// A single proctoring event logged by the browser during the test
export interface IProctoringEvent {
  type: string; // "NO_FACE" | "MULTIPLE_FACES" | "TAB_SWITCH" | "WINDOW_BLUR" | "PASTE_DETECTED"
  timestamp: number; // Unix ms — used to build the chronological flags timeline
  questionId?: string; // which question was active at the time of the event
  details?: string; // e.g. "2 faces detected" or "No face for 10s"
}

// Top-level Session document interface
export interface ISession extends Document {
  assessmentId: Types.ObjectId; // reference to the Assessment with the questions
  status: "pending" | "in_progress" | "submitted" | "completed";
  answers: IAnswer[];
  proctoringLog: IProctoringEvent[];
  startedAt?: Date; // set when candidate opens the test page
  submittedAt?: Date; // set when candidate clicks Submit
  ipAddress?: string; // stored for audit purposes
  userAgent?: string; // browser info for audit
  createdAt: Date;
  updatedAt: Date;
}

const AnswerSchema = new Schema<IAnswer>(
  {
    questionId: { type: String, required: true },
    type: { type: String, enum: ["mcq", "short_answer"], required: true },
    value: { type: String, default: "" },
    timeSpentSeconds: { type: Number, default: 0 },
    openedAt: { type: Number, default: 0 },
    submittedAt: { type: Number, default: 0 },
  },
  { _id: false } // no _id for embedded sub-documents
);

const ProctoringEventSchema = new Schema<IProctoringEvent>(
  {
    type: { type: String, required: true },
    timestamp: { type: Number, required: true },
    questionId: { type: String },
    details: { type: String },
  },
  { _id: false }
);

const SessionSchema = new Schema<ISession>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: "Assessment", required: true },
    status: {
      type: String,
      enum: ["pending", "in_progress", "submitted", "completed"],
      default: "pending",
    },
    answers: [AnswerSchema],
    proctoringLog: [ProctoringEventSchema],
    startedAt: { type: Date },
    submittedAt: { type: Date },
    ipAddress: { type: String },
    userAgent: { type: String },
  },
  { timestamps: true }
);

// Guard against model re-registration during Next.js hot-reload
export const Session =
  mongoose.models.Session ?? mongoose.model<ISession>("Session", SessionSchema);
