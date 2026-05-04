"use client";

// Question navigation dots shown at the bottom of the test
// Each dot shows whether the question is answered, active, or unanswered

interface Props {
  total: number; // total number of questions
  activeIndex: number; // currently displayed question (0-based)
  answeredIds: Set<string>; // set of question IDs that have a non-empty answer
  questionIds: string[]; // ordered list of question IDs for lookup
  onNavigate: (index: number) => void; // called when candidate clicks a dot
}

export function QuestionNav({ total, activeIndex, answeredIds, questionIds, onNavigate }: Props) {
  return (
    <div className="flex flex-wrap gap-2 justify-center mt-6">
      {Array.from({ length: total }, (_, i) => {
        const isActive = i === activeIndex; // currently visible question
        const isAnswered = answeredIds.has(questionIds[i]); // has a non-empty response

        return (
          <button
            key={i}
            onClick={() => onNavigate(i)}
            title={`Question ${i + 1}${isAnswered ? " (answered)" : ""}`}
            className={`w-9 h-9 rounded-full text-xs font-semibold border-2 transition-colors
              ${isActive
                ? "border-blue-500 bg-blue-500 text-white" // active question: filled blue
                : isAnswered
                ? "border-green-400 bg-green-50 text-green-700" // answered: green outline
                : "border-gray-300 bg-white text-gray-500 hover:border-gray-400" // unanswered: gray
              }`}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}
