"use client";

// Browser-side webcam face detection using @vladmandic/face-api
// Detects: no face present, multiple faces, face left frame
// Must be loaded with dynamic(..., { ssr: false }) to prevent server-side crashes

import { useEffect, useRef, useCallback } from "react";
import { ProctoringEvent } from "@/types/proctoring";

interface Props {
  onEvent: (event: ProctoringEvent) => void; // bubbles face events up to ProctoringWrapper
  activeQuestionId: string; // attached to events so results report shows which question
  isActive: boolean; // proctoring only runs while the test is in progress
}

export function WebcamMonitor({ onEvent, activeQuestionId, isActive }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null); // live webcam feed
  const modelsLoadedRef = useRef(false); // guard against re-loading models on re-render
  const noFaceSecondsRef = useRef(0); // tracks consecutive seconds with no detected face
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null); // polling interval handle
  const streamRef = useRef<MediaStream | null>(null); // stored so we can stop tracks on cleanup

  // Loads face-api model weights from /public/models/ and starts the webcam stream
  const initFaceApi = useCallback(async () => {
    if (modelsLoadedRef.current) return; // only load once per page lifecycle

    try {
      // Dynamically import face-api to ensure it never runs server-side
      const faceapi = await import("@vladmandic/face-api");

      // Load only the lightweight tiny face detector — sufficient for presence/count detection
      // Model files are served from /public/models/ as static assets
      await faceapi.nets.tinyFaceDetector.loadFromUri("/models");

      modelsLoadedRef.current = true; // mark as loaded so we don't reload on re-render

      // Request webcam access from the browser
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user" }, // front camera, low res is fine
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      // Webcam permission denied or model load failed — proctoring continues without face detection
      console.warn("[WebcamMonitor] Could not initialise face detection:", err);
    }
  }, []);

  // Load models when the component mounts
  useEffect(() => {
    initFaceApi();
    return () => {
      // Stop all webcam tracks when the test ends or component unmounts
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [initFaceApi]);

  // Start or stop the detection polling loop based on isActive
  useEffect(() => {
    if (!isActive) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    // Run face detection every 2 seconds — frequent enough to catch violations, light on CPU
    intervalRef.current = setInterval(async () => {
      if (!videoRef.current || !modelsLoadedRef.current) return;
      if (videoRef.current.readyState < 2) return; // video not ready yet

      try {
        const faceapi = await import("@vladmandic/face-api");
        const detections = await faceapi.detectAllFaces(
          videoRef.current,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 224, // lower input size for faster inference
            scoreThreshold: 0.5, // only count faces with >= 50% confidence
          })
        );

        if (detections.length === 0) {
          noFaceSecondsRef.current += 2; // each interval tick = 2 seconds
          // Only fire the event after 5 consecutive seconds of no face
          if (noFaceSecondsRef.current >= 5) {
            onEvent({
              type: "NO_FACE",
              timestamp: Date.now(),
              questionId: activeQuestionId,
              details: `No face detected for ${noFaceSecondsRef.current}s`,
            });
          }
        } else {
          noFaceSecondsRef.current = 0; // reset the counter when face reappears
        }

        // Fire once when multiple faces are detected in the same frame
        if (detections.length > 1) {
          onEvent({
            type: "MULTIPLE_FACES",
            timestamp: Date.now(),
            questionId: activeQuestionId,
            details: `${detections.length} faces detected simultaneously`,
          });
        }
      } catch {
        // Ignore transient errors — detection will retry on the next interval tick
      }
    }, 2000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, activeQuestionId, onEvent]);

  // Small floating video preview anchored to the bottom-right corner
  // Visible to the candidate so they know they're being monitored
  return (
    <div className="fixed bottom-4 right-4 w-36 h-24 rounded-xl overflow-hidden border-2 border-gray-300 shadow-lg bg-black z-40">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline // required on iOS to play inline without fullscreen
        className="w-full h-full object-cover"
      />
      {/* Recording indicator dot */}
      <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
    </div>
  );
}
