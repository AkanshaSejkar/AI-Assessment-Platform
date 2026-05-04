"use client";

// Step-by-step progress display shown while the resume is being processed
// Each step has a label and a visual state: pending | active | done | error

import { CheckCircle, Circle, Loader2, XCircle } from "lucide-react";

export type StepStatus = "pending" | "active" | "done" | "error";

export interface ProgressStep {
  label: string; // e.g. "Parsing resume text"
  status: StepStatus;
}

interface Props {
  steps: ProgressStep[];
}

// Maps each step status to an icon and colour
function StepIcon({ status }: { status: StepStatus }) {
  if (status === "done") return <CheckCircle className="w-5 h-5 text-green-500" />;
  if (status === "active") return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
  if (status === "error") return <XCircle className="w-5 h-5 text-red-500" />;
  return <Circle className="w-5 h-5 text-gray-300" />;
}

export function UploadProgress({ steps }: Props) {
  return (
    <div className="w-full max-w-md mx-auto mt-6 space-y-3">
      {steps.map((step, i) => (
        <div key={i} className="flex items-center gap-3">
          <StepIcon status={step.status} />
          <span
            className={`text-sm font-medium ${
              step.status === "active"
                ? "text-blue-600"
                : step.status === "done"
                ? "text-green-600"
                : step.status === "error"
                ? "text-red-600"
                : "text-gray-400"
            }`}
          >
            {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}
