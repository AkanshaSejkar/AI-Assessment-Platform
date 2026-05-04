// Grading logic for both MCQ (instant) and short answer (GPT-4o rubric-based)

import { getOpenAIClient } from "./openai";
import { Question, Answer, CandidateInfo } from "@/types/assessment";
import { QuestionResult } from "@/types/result";

// System prompt for the grader — low temperature + structured JSON for consistent scoring
const GRADER_SYSTEM = `You are an expert technical assessor. Grade the candidate's answer
strictly and fairly on a scale of 0 to 10. Output ONLY valid JSON matching the schema exactly.`;

// Builds the grading prompt for a single short-answer question
function buildGradingPrompt(
  question: Question,
  candidateAnswer: string,
  candidate: CandidateInfo
): string {
  return `QUESTION: ${question.text}

RUBRIC: ${question.rubric ?? "Grade on accuracy, depth, and clarity."}

CANDIDATE'S ANSWER:
---
${candidateAnswer || "(no answer provided)"}
---

CONTEXT:
- Skills: ${candidate.skills.join(", ")}
- Experience Level: ${candidate.experienceYears} years

Return ONLY this JSON:
{
  "score": 7,
  "maxScore": 10,
  "feedback": "Clear explanation of strengths and gaps.",
  "strengths": ["correctly identified X", "good example of Y"],
  "gaps": ["did not mention Z", "shallow treatment of W"]
}`;
}

// Auto-grades an MCQ answer — pure comparison, no API call needed
export function gradeMCQ(question: Question, answer: Answer): QuestionResult {
  const isCorrect =
    answer.value.trim().toUpperCase() === (question.correctOption ?? "").toUpperCase();

  return {
    questionId: question.id,
    type: "mcq",
    questionText: question.text,
    topic: question.topic,
    candidateAnswer: answer.value,
    isCorrect,
    score: isCorrect ? 1 : 0, // MCQ is binary: 1 point for correct, 0 for wrong
    maxScore: 1,
    timeSpentSeconds: answer.timeSpentSeconds,
  };
}

// Grades a short-answer question using GPT-4o with the question's rubric
// Returns a score 0-10 plus actionable feedback, strengths, and gaps
export async function gradeShortAnswer(
  question: Question,
  answer: Answer,
  candidate: CandidateInfo
): Promise<QuestionResult> {
  const client = getOpenAIClient();

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    temperature: 0.1, // low temperature for consistent, reproducible scoring
    response_format: { type: "json_object" },
    max_tokens: 500, // feedback fits comfortably in 500 tokens
    messages: [
      { role: "system", content: GRADER_SYSTEM },
      {
        role: "user",
        content: buildGradingPrompt(question, answer.value, candidate),
      },
    ],
  });

  const content = response.choices[0].message.content ?? "{}";

  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/); // extract JSON even if wrapped in prose
    const parsed = JSON.parse(jsonMatch?.[0] ?? "{}");

    return {
      questionId: question.id,
      type: "short_answer",
      questionText: question.text,
      topic: question.topic,
      candidateAnswer: answer.value,
      score: typeof parsed.score === "number" ? Math.min(10, Math.max(0, parsed.score)) : 0,
      maxScore: 10,
      feedback: parsed.feedback ?? "",
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
      timeSpentSeconds: answer.timeSpentSeconds,
    };
  } catch {
    // If GPT returns malformed JSON, give 0 points and note the grading failure
    return {
      questionId: question.id,
      type: "short_answer",
      questionText: question.text,
      topic: question.topic,
      candidateAnswer: answer.value,
      score: 0,
      maxScore: 10,
      feedback: "Grading could not be completed.",
      timeSpentSeconds: answer.timeSpentSeconds,
    };
  }
}

// Grades all questions in the assessment — MCQ and short answers in parallel
// Returns the full array of QuestionResults ready to save to the Result document
export async function gradeAllAnswers(
  questions: Question[],
  answers: Answer[],
  candidate: CandidateInfo
): Promise<QuestionResult[]> {
  // Build a lookup map for O(1) access to each answer by questionId
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  // Grade each question, using Promise.all for short answers to run in parallel
  const gradePromises = questions.map((question) => {
    const answer = answerMap.get(question.id) ?? {
      questionId: question.id,
      type: question.type,
      value: "", // treat unanswered questions as blank
      timeSpentSeconds: 0,
      openedAt: 0,
      submittedAt: 0,
    };

    if (question.type === "mcq") {
      // MCQ grading is synchronous — wrap in Promise.resolve to fit the parallel pattern
      return Promise.resolve(gradeMCQ(question, answer));
    } else {
      // Short-answer grading makes an async GPT-4o API call
      return gradeShortAnswer(question, answer, candidate);
    }
  });

  // Run all grading tasks concurrently — short-answer calls fire simultaneously
  return Promise.all(gradePromises);
}

// Converts a percentage score to a letter grade
export function calculateGrade(percentage: number): string {
  if (percentage >= 90) return "A";
  if (percentage >= 80) return "B";
  if (percentage >= 70) return "C";
  if (percentage >= 60) return "D";
  return "F";
}
