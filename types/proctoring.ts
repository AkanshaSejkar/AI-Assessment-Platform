// TypeScript types for all proctoring events captured during the test

// All possible event types that the proctoring system can fire
export type ProctoringEventType =
  | "NO_FACE" // face-api.js detected no face for >= 5 seconds
  | "MULTIPLE_FACES" // face-api.js detected more than one face in frame
  | "FACE_LEFT_FRAME" // face briefly left the camera frame
  | "TAB_SWITCH" // browser tab became hidden (visibilitychange)
  | "WINDOW_BLUR" // browser window lost focus
  | "PASTE_DETECTED"; // candidate pasted text into an answer field

// A single proctoring event logged during the test session
export interface ProctoringEvent {
  type: ProctoringEventType;
  timestamp: number; // Unix ms — used to build the timeline in the results report
  questionId?: string; // which question was active when the event occurred
  details?: string; // human-readable detail, e.g. "2 faces detected" or "No face for 8s"
}

// Summary counts computed from the proctoring log on submission
export interface ProctoringFlags {
  totalFlags: number;
  noFaceCount: number;
  multipleFacesCount: number;
  tabSwitchCount: number;
  windowBlurCount: number;
  pasteCount: number;
  // computed from totalFlags: low < 3, medium < 8, high >= 8
  suspicionLevel: "low" | "medium" | "high";
}
