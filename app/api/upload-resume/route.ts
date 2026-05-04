// API Route: POST /api/upload-resume
// Accepts a multipart form upload, parses the resume file, extracts candidate info,
// and returns the extracted text + structured candidate profile

import { NextResponse } from "next/server";
import { parseResume } from "@/lib/resume-parser";
import { extractCandidateInfo } from "@/lib/candidate-extractor";
import { randomUUID } from "crypto";

// Force Node.js runtime so pdf-parse and mammoth can access the filesystem
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // Parse the multipart form data sent by the ResumeDropzone component
    const formData = await request.formData();
    const file = formData.get("resume") as File | null;

    // Validate that a file was actually included in the request
    if (!file) {
      return NextResponse.json({ error: "No resume file provided." }, { status: 400 });
    }

    // Enforce a 5MB file size limit — most resumes are < 500KB
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB in bytes
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large. Maximum size is 5MB." }, { status: 400 });
    }

    // Convert the File object to a Node.js Buffer for pdf-parse / mammoth
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extract plain text from the PDF or DOCX
    const extractedText = await parseResume(buffer, file.type);

    // Validate that we actually got text out — an empty result means parsing failed silently
    if (!extractedText || extractedText.trim().length < 50) {
      return NextResponse.json(
        { error: "Could not extract text from the resume. Please ensure the file is not scanned/image-based." },
        { status: 422 }
      );
    }

    // Use GPT-4o-mini to extract structured fields from the raw resume text
    const candidateInfo = await extractCandidateInfo(extractedText);

    // Generate a unique ID to link this upload to the subsequent assessment generation call
    const uploadId = randomUUID();

    return NextResponse.json({
      uploadId, // used as a foreign key when creating the Assessment document
      extractedText,
      candidateInfo,
    });
  } catch (error) {
    console.error("[upload-resume] Error:", error);
    return NextResponse.json(
      { error: "Failed to process resume. Please try again." },
      { status: 500 }
    );
  }
}
