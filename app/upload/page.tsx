"use client";

// Resume upload page — step 1 of the assessment flow
// Handles file selection → upload → resume parsing → assessment generation → redirect to test

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ResumeDropzone } from "@/components/upload/ResumeDropzone";
import { UploadProgress, ProgressStep } from "@/components/upload/UploadProgress";
import { FileText } from "lucide-react";

export default function UploadPage() {
  const router = useRouter();

  // Tracks whether any async operation is currently running (blocks re-upload)
  const [isProcessing, setIsProcessing] = useState(false);

  // Each step is shown in the UploadProgress component with its current status
  const [steps, setSteps] = useState<ProgressStep[]>([
    { label: "Reading resume file", status: "pending" },
    { label: "Extracting candidate profile", status: "pending" },
    { label: "Generating personalised questions", status: "pending" },
    { label: "Preparing your test", status: "pending" },
  ]);

  // [errorMsg] displayed to the user if any step fails
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Updates a single step's status by index — keeps other steps unchanged
  const updateStep = useCallback((index: number, status: ProgressStep["status"]) => {
    setSteps((prev) =>
      prev.map((s, i) => (i === index ? { ...s, status } : s))
    );
  }, []);

  // Called by ResumeDropzone when the candidate drops or selects a file
  const handleFileSelected = useCallback(
    async (file: File) => {
      setIsProcessing(true);
      setErrorMsg(null);
      // Reset all steps to pending before starting a fresh run
      setSteps((prev) => prev.map((s) => ({ ...s, status: "pending" })));

      try {
        // ── Step 1: Upload and parse the resume file ──────────────────────────
        updateStep(0, "active");
        const formData = new FormData();
        formData.append("resume", file); // key must match what the API route expects

        const uploadRes = await fetch("/api/upload-resume", {
          method: "POST",
          body: formData, // multipart — do NOT set Content-Type header (browser sets boundary)
        });

        if (!uploadRes.ok) {
          const err = await uploadRes.json();
          throw new Error(err.error ?? "Failed to parse resume.");
        }

        const { uploadId, extractedText, candidateInfo } = await uploadRes.json();
        updateStep(0, "done");

        // ── Step 2: Candidate profile extracted (done alongside step 1) ───────
        updateStep(1, "active");
        await new Promise((r) => setTimeout(r, 400)); // brief visual pause so users see it
        updateStep(1, "done");

        // ── Step 3: Generate assessment questions via GPT-4o ─────────────────
        updateStep(2, "active");
        const genRes = await fetch("/api/generate-assessment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uploadId, extractedText, candidateInfo }),
        });

        if (!genRes.ok) {
          const err = await genRes.json();
          throw new Error(err.error ?? "Failed to generate assessment.");
        }

        const { sessionId } = await genRes.json();
        updateStep(2, "done");

        // ── Step 4: Navigate to the test page ────────────────────────────────
        updateStep(3, "active");
        await new Promise((r) => setTimeout(r, 300)); // brief pause before redirect
        updateStep(3, "done");

        // Redirect the candidate to their unique test session
        router.push(`/assessment/${sessionId}`);
      } catch (err: unknown) {
        // Mark the currently active step as errored and show the error message
        setSteps((prev) =>
          prev.map((s) => (s.status === "active" ? { ...s, status: "error" } : s))
        );
        setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        setIsProcessing(false);
      }
    },
    [router, updateStep]
  );

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg">
        {/* Page header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 mb-4">
            <FileText className="w-7 h-7 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Upload Your Resume</h1>
          <p className="text-sm text-gray-500 mt-2">
            We&apos;ll generate a personalised assessment based on your skills and experience.
          </p>
        </div>

        {/* Dropzone — disabled while processing to prevent double uploads */}
        <ResumeDropzone onFileSelected={handleFileSelected} disabled={isProcessing} />

        {/* Step-by-step progress display (only visible once a file is chosen) */}
        {isProcessing && <UploadProgress steps={steps} />}

        {/* Error message shown if any step fails */}
        {errorMsg && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Helper text about accepted file formats */}
        <p className="text-xs text-center text-gray-400 mt-6">
          Accepts PDF and DOCX · Max 5MB · Processing typically takes 20–40 seconds
        </p>
      </div>
    </main>
  );
}
