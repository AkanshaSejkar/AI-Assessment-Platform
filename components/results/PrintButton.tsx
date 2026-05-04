"use client";

// Small client component just for the browser print action
// Extracted because onClick cannot be used directly in server components

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()} // triggers the browser's native print/save-as-PDF dialog
      className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 border border-gray-200 rounded-lg px-4 py-2 bg-white hover:bg-gray-50 transition-colors print:hidden"
    >
      <Printer className="w-4 h-4" />
      Print Report
    </button>
  );
}
