"use client";

// Orchestrates all proctoring mechanisms:
// 1. Mounts WebcamMonitor (face detection)
// 2. Attaches tab-switch / window-blur listeners
// 3. Provides a shared event collector for all child components
// 4. Shows ProctoringAlertBanner for each new event

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ProctoringEvent, ProctoringEventType } from "@/types/proctoring";
import { ProctoringAlertBanner } from "./ProctoringAlertBanner";

// Load WebcamMonitor with SSR disabled — face-api.js accesses window/document on import
const WebcamMonitor = dynamic(
  () => import("./WebcamMonitor").then((m) => m.WebcamMonitor),
  { ssr: false }
);

interface Props {
  children: React.ReactNode; // the test-taking UI that sits inside the proctoring shell
  activeQuestionId: string; // passed to events so we know which question was active
  isActive: boolean; // set to false after the test is submitted
  onEventLogged: (event: ProctoringEvent) => void; // bubbles events up to AssessmentShell
}

// Deduplication window: don't fire the same event type more than once every 10 seconds
const DEDUP_WINDOW_MS = 10_000;

export function ProctoringWrapper({ children, activeQuestionId, isActive, onEventLogged }: Props) {
  const [activeAlert, setActiveAlert] = useState<ProctoringEventType | null>(null);
  const lastEventTimeRef = useRef<Partial<Record<ProctoringEventType, number>>>({}); // tracks last fire time per event type

  // Central event handler — deduplicates rapid consecutive events of the same type,
  // shows the alert banner, and bubbles the event to the parent
  const addEvent = useCallback(
    (event: ProctoringEvent) => {
      if (!isActive) return; // ignore events after test submission

      const now = Date.now();
      const lastTime = lastEventTimeRef.current[event.type] ?? 0;

      // Skip if this event type was already logged within the dedup window
      if (now - lastTime < DEDUP_WINDOW_MS) return;

      lastEventTimeRef.current[event.type] = now; // record the latest fire time
      setActiveAlert(event.type); // show the floating alert banner
      onEventLogged(event); // persist the event in the parent's proctoring log
    },
    [isActive, onEventLogged]
  );

  // Tab switch detection: fires when document.hidden becomes true
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        addEvent({
          type: "TAB_SWITCH",
          timestamp: Date.now(),
          questionId: activeQuestionId,
          details: "Browser tab became hidden",
        });
      }
    };

    // Window blur: fires when the candidate clicks outside the browser window
    const handleBlur = () => {
      addEvent({
        type: "WINDOW_BLUR",
        timestamp: Date.now(),
        questionId: activeQuestionId,
        details: "Browser window lost focus",
      });
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [activeQuestionId, addEvent]); // re-attach when question changes to capture the correct questionId

  return (
    <>
      {/* Floating alert shown when any proctoring event fires */}
      <ProctoringAlertBanner
        eventType={activeAlert}
        onDismiss={() => setActiveAlert(null)}
      />

      {/* Face detection webcam overlay — only active during the test */}
      <WebcamMonitor
        onEvent={addEvent}
        activeQuestionId={activeQuestionId}
        isActive={isActive}
      />

      {/* The actual test UI — wrapped so proctoring monitors everything inside it */}
      {children}
    </>
  );
}
