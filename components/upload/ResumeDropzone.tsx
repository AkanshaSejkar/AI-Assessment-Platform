"use client"; // runs in the browser — handles drag events and file input

// Drag-and-drop file upload zone for PDF and DOCX resumes
// Accepts drag-over, drag-leave, drop, and click-to-browse interactions

import { useState, useCallback, useRef } from "react";
import { Upload, FileText } from "lucide-react";

interface Props {
  onFileSelected: (file: File) => void; // called when a valid file is chosen
  disabled?: boolean; // disables the zone while upload is in progress
}

// MIME types accepted by the dropzone
const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export function ResumeDropzone({ onFileSelected, disabled }: Props) {
  const [isDragOver, setIsDragOver] = useState(false); // tracks drag-hover visual state
  const [error, setError] = useState<string | null>(null); // shown when wrong file type is dropped
  const inputRef = useRef<HTMLInputElement>(null); // hidden <input type="file"> for click-to-browse

  // Validates the file type and calls the parent callback
  const handleFile = useCallback(
    (file: File) => {
      setError(null);
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError("Only PDF and DOCX files are accepted."); // user-facing error
        return;
      }
      onFileSelected(file); // bubble up to the upload page for processing
    },
    [onFileSelected]
  );

  // Called when user drops a file onto the zone
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0]; // only process the first dropped file
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div
      // Visual state: blue border when dragging over, gray otherwise
      className={`relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl cursor-pointer transition-colors
        ${isDragOver ? "border-blue-500 bg-blue-50" : "border-gray-300 bg-gray-50 hover:bg-gray-100"}
        ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={disabled ? undefined : handleDrop}
      onClick={() => !disabled && inputRef.current?.click()} // open system file dialog on click
    >
      {/* Hidden native file input — programmatically clicked by the dropzone */}
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept=".pdf,.docx"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />

      <Upload className="w-10 h-10 text-gray-400 mb-3" />
      <p className="text-lg font-medium text-gray-700">
        {isDragOver ? "Drop your resume here" : "Drag & drop your resume"}
      </p>
      <p className="text-sm text-gray-500 mt-1">or click to browse</p>
      <div className="flex gap-2 mt-3">
        {/* Badge showing accepted file types */}
        {["PDF", "DOCX"].map((ext) => (
          <span key={ext} className="flex items-center gap-1 text-xs bg-white border border-gray-200 rounded-full px-3 py-1 text-gray-600">
            <FileText className="w-3 h-3" /> {ext}
          </span>
        ))}
      </div>

      {/* Error message shown when an unsupported file type is dropped */}
      {error && (
        <p className="absolute bottom-3 text-sm text-red-500 font-medium">{error}</p>
      )}
    </div>
  );
}
