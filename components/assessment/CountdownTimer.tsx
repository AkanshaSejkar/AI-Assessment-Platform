"use client";

// Per-question countdown timer — counts down from suggestedTimeSeconds
// Turns red in the final 30 seconds to warn the candidate

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface Props {
  initialSeconds: number; // the suggestedTimeSeconds for the current question
  onExpire?: () => void; // called when the timer reaches zero (optional — doesn't force submit)
  resetKey: string; // changing this prop resets the timer (use the question ID)
}

// Formats seconds into MM:SS display string, e.g. 125 → "2:05"
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function CountdownTimer({ initialSeconds, onExpire, resetKey }: Props) {
  const [remaining, setRemaining] = useState(initialSeconds); // seconds left on the clock

  // Reset the timer whenever the active question changes (resetKey = question ID)
  useEffect(() => {
    setRemaining(initialSeconds);
  }, [resetKey, initialSeconds]);

  // Tick the timer down every second
  useEffect(() => {
    if (remaining <= 0) {
      onExpire?.(); // notify parent — parent decides whether to auto-advance
      return;
    }
    const tick = setTimeout(() => setRemaining((s) => s - 1), 1000); // decrement once per second
    return () => clearTimeout(tick); // cleanup on unmount or when remaining changes
  }, [remaining, onExpire]);

  // Turn the timer red when under 30 seconds to create urgency
  const isUrgent = remaining <= 30 && remaining > 0;

  return (
    <div
      className={`flex items-center gap-1.5 text-sm font-mono font-semibold px-3 py-1.5 rounded-full
        ${isUrgent ? "text-red-600 bg-red-50 border border-red-200" : "text-gray-600 bg-gray-100"}`}
    >
      <Clock className={`w-4 h-4 ${isUrgent ? "text-red-500" : "text-gray-500"}`} />
      {formatTime(remaining)}
    </div>
  );
}
