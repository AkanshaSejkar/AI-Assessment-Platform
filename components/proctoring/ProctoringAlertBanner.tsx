"use client";

// Floating alert banner that appears briefly when a proctoring event is detected
// Auto-dismisses after 4 seconds to avoid distracting the candidate indefinitely

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { ProctoringEventType } from "@/types/proctoring";

interface Props {
  eventType: ProctoringEventType | null; // null means no active alert
  onDismiss: () => void; // called after the auto-dismiss timeout
}

// Human-readable messages for each proctoring event type
const ALERT_MESSAGES: Record<ProctoringEventType, string> = {
  NO_FACE: "⚠️ Your face is not visible. Please stay in front of the camera.",
  MULTIPLE_FACES: "⚠️ Multiple faces detected. Only the candidate should be visible.",
  FACE_LEFT_FRAME: "⚠️ You left the camera frame. Please stay visible.",
  TAB_SWITCH: "⚠️ Tab switch detected. Please stay on this page during the test.",
  WINDOW_BLUR: "⚠️ You switched away from this window. This has been recorded.",
  PASTE_DETECTED: "⚠️ Paste detected. Using external content has been logged.",
};

export function ProctoringAlertBanner({ eventType, onDismiss }: Props) {
  // Auto-dismiss the banner after 4 seconds so it doesn't cover answers permanently
  useEffect(() => {
    if (!eventType) return;
    const timer = setTimeout(onDismiss, 4000); // 4 second display window
    return () => clearTimeout(timer);
  }, [eventType, onDismiss]);

  // Render nothing if there's no active event
  if (!eventType) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3
      bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-5 py-3 shadow-lg max-w-md">
      <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
      <p className="text-sm font-medium flex-1">{ALERT_MESSAGES[eventType]}</p>
      {/* Manual dismiss button in addition to auto-dismiss */}
      <button onClick={onDismiss} className="text-amber-500 hover:text-amber-700">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
