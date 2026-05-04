// Landing page — the first screen candidates see
// Explains the assessment flow and provides a single CTA to begin

import Link from "next/link";
import { Brain, FileText, Monitor, Award, ArrowRight } from "lucide-react";

// Each step in the assessment pipeline shown as cards below the hero
const STEPS = [
  {
    icon: FileText,
    title: "Upload Resume",
    description: "Upload your PDF or DOCX resume. AI extracts your skills and experience automatically.",
  },
  {
    icon: Brain,
    title: "AI Generates Assessment",
    description: "GPT-4o creates a personalised test with MCQ and essay questions tailored to your profile.",
  },
  {
    icon: Monitor,
    title: "Take the Test",
    description: "Answer questions at your own pace. Live proctoring monitors the session for fairness.",
  },
  {
    icon: Award,
    title: "Get Your Results",
    description: "Receive a detailed report with scores, per-question AI feedback, and a proctoring summary.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
      {/* Hero section */}
      <div className="text-center max-w-2xl mb-16">
        {/* "Powered by GPT-4o" badge */}
        <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 text-blue-700 text-sm font-medium rounded-full px-4 py-1.5 mb-6">
          <Brain className="w-4 h-4" />
          Powered by GPT-4o
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight mb-4">
          AI-Powered Candidate
          <br />
          <span className="text-blue-600">Assessment Platform</span>
        </h1>

        <p className="text-lg text-gray-500 mb-8 leading-relaxed">
          Upload your resume and receive a personalised technical assessment — generated,
          proctored, and graded entirely by AI.
        </p>

        {/* Primary CTA — takes the candidate to the resume upload page */}
        <Link
          href="/upload"
          className="inline-flex items-center gap-2 bg-blue-600 text-white font-semibold text-base px-8 py-4 rounded-xl shadow-md hover:bg-blue-700 transition-colors"
        >
          Start Your Assessment <ArrowRight className="w-5 h-5" />
        </Link>
      </div>

      {/* Four-step pipeline cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl w-full">
        {STEPS.map((step, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center hover:shadow-md transition-shadow"
          >
            {/* Numbered step badge */}
            <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 font-bold text-lg flex items-center justify-center mx-auto mb-4">
              {i + 1}
            </div>
            <step.icon className="w-7 h-7 text-blue-500 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-900 mb-2">{step.title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed">{step.description}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
