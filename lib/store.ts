// File-based JSON store — replaces MongoDB for local development
// Stores assessments, sessions, and results as JSON files in the /data directory
// No external database required — data persists across server restarts

import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

// All JSON data files live in /data at the project root
const DATA_DIR = path.join(process.cwd(), "data");

// Ensure the /data directory exists on first use
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Read all records from a JSON collection file
// Returns an empty array if the file doesn't exist yet
function readCollection<T>(name: string): T[] {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) return []; // first access — file not created yet
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T[];
  } catch {
    return []; // corrupted file — start fresh rather than crashing
  }
}

// Write the full array back to the collection file (replaces entire file)
function writeCollection<T>(name: string, data: T[]): void {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

// ─── Assessment ───────────────────────────────────────────────────────────────

export interface StoredAssessment {
  _id: string;
  uploadId: string;
  candidateInfo: {
    name: string;
    email: string;
    skills: string[];
    jobRoles: string[];
    experienceYears: number;
  };
  extractedResumeText: string;
  questions: StoredQuestion[];
  createdAt: string; // ISO string — same as Mongoose timestamps
}

export interface StoredQuestion {
  id: string;
  type: "mcq" | "short_answer";
  text: string;
  options?: Record<string, string>; // plain object — no Mongoose Map
  correctOption?: string;
  rubric?: string;
  topic: string;
  difficulty: string;
  suggestedTimeSeconds: number;
}

// Saves a new assessment and returns the complete record with a generated _id
export function createAssessment(data: Omit<StoredAssessment, "_id" | "createdAt">): StoredAssessment {
  const record: StoredAssessment = {
    ...data,
    _id: randomUUID(), // generate a unique ID without MongoDB
    createdAt: new Date().toISOString(),
  };
  const all = readCollection<StoredAssessment>("assessments");
  all.push(record);
  writeCollection("assessments", all);
  return record;
}

// Retrieves an assessment by its _id, or null if not found
export function findAssessmentById(id: string): StoredAssessment | null {
  const all = readCollection<StoredAssessment>("assessments");
  return all.find((a) => a._id === id) ?? null;
}

// ─── Session ──────────────────────────────────────────────────────────────────

export interface StoredAnswer {
  questionId: string;
  type: "mcq" | "short_answer";
  value: string;
  timeSpentSeconds: number;
  openedAt: number;
  submittedAt: number;
}

export interface StoredProctoringEvent {
  type: string;
  timestamp: number;
  questionId?: string;
  details?: string;
}

export interface StoredSession {
  _id: string;
  assessmentId: string; // plain string ID — no ObjectId
  status: "pending" | "in_progress" | "submitted" | "completed";
  answers: StoredAnswer[];
  proctoringLog: StoredProctoringEvent[];
  startedAt?: string;
  submittedAt?: string;
  createdAt: string;
}

// Creates a new session and returns it with a generated _id
export function createSession(data: Omit<StoredSession, "_id" | "createdAt">): StoredSession {
  const record: StoredSession = {
    ...data,
    _id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const all = readCollection<StoredSession>("sessions");
  all.push(record);
  writeCollection("sessions", all);
  return record;
}

// Retrieves a session by _id, or null if not found
export function findSessionById(id: string): StoredSession | null {
  const all = readCollection<StoredSession>("sessions");
  return all.find((s) => s._id === id) ?? null;
}

// Updates specific fields of an existing session by _id
export function updateSession(id: string, updates: Partial<StoredSession>): void {
  const all = readCollection<StoredSession>("sessions");
  const index = all.findIndex((s) => s._id === id);
  if (index === -1) return; // session not found — nothing to update
  all[index] = { ...all[index], ...updates }; // merge updates into existing record
  writeCollection("sessions", all);
}

// ─── Result ───────────────────────────────────────────────────────────────────

export interface StoredQuestionResult {
  questionId: string;
  type: "mcq" | "short_answer";
  questionText: string;
  topic: string;
  candidateAnswer: string;
  isCorrect?: boolean;
  score: number;
  maxScore: number;
  feedback?: string;
  strengths?: string[];
  gaps?: string[];
  timeSpentSeconds: number;
}

export interface StoredProctoringFlags {
  totalFlags: number;
  noFaceCount: number;
  multipleFacesCount: number;
  tabSwitchCount: number;
  windowBlurCount: number;
  pasteCount: number;
  suspicionLevel: "low" | "medium" | "high";
}

export interface StoredResult {
  _id: string;
  sessionId: string; // plain string
  assessmentId: string; // plain string
  candidateInfo: { name: string; email: string };
  questionResults: StoredQuestionResult[];
  totalScore: number;
  maxScore: number;
  percentage: number;
  grade: string;
  proctoringFlags: StoredProctoringFlags;
  gradedAt: string;
  createdAt: string;
}

// Saves a new result and returns it with a generated _id
export function createResult(data: Omit<StoredResult, "_id" | "createdAt">): StoredResult {
  const record: StoredResult = {
    ...data,
    _id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const all = readCollection<StoredResult>("results");
  all.push(record);
  writeCollection("results", all);
  return record;
}

// Finds a result by its sessionId (not the result's own _id)
export function findResultBySessionId(sessionId: string): StoredResult | null {
  const all = readCollection<StoredResult>("results");
  return all.find((r) => r.sessionId === sessionId) ?? null;
}
