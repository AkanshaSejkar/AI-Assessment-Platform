"use client";

// Radio button group for MCQ questions
// Renders four labelled options (A / B / C / D) with accessible click targets

interface Props {
  options: Record<string, string>; // { A: "option text", B: "...", C: "...", D: "..." }
  selected: string; // currently selected letter, or "" if none selected
  onChange: (letter: string) => void; // called when candidate picks an option
  disabled?: boolean; // lock options after test is submitted
}

export function MCQOptions({ options, selected, onChange, disabled }: Props) {
  return (
    <div className="space-y-3 mt-4">
      {Object.entries(options).map(([letter, text]) => {
        const isSelected = selected === letter;

        return (
          <button
            key={letter}
            type="button"
            disabled={disabled}
            onClick={() => onChange(letter)} // update the parent's answer state
            className={`w-full text-left flex items-start gap-3 px-4 py-3 rounded-lg border-2 transition-colors
              ${isSelected
                ? "border-blue-500 bg-blue-50 text-blue-900" // highlighted state for selected option
                : "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-gray-800"
              }
              ${disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
          >
            {/* Letter badge — A / B / C / D */}
            <span
              className={`flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full text-sm font-bold
                ${isSelected ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-600"}`}
            >
              {letter}
            </span>
            <span className="text-sm leading-relaxed">{text}</span>
          </button>
        );
      })}
    </div>
  );
}
