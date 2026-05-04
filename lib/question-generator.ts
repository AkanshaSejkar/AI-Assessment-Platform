// Generates a tailored set of assessment questions from candidate resume data using GPT-4o
// Produces 10-15 questions: 5-8 MCQ (auto-gradable) + 3-5 short answer (GPT-4o graded)

import { getOpenAIClient } from "./openai";
import { Question, CandidateInfo } from "@/types/assessment";

// System prompt establishes GPT-4o's role as a technical interviewer
const SYSTEM_PROMPT = `You are an expert technical interviewer. Your task is to generate a
customized assessment based on a candidate's resume. Questions must directly reflect the
candidate's specific skills and experience level. Output ONLY valid JSON matching the schema exactly.`;

// Builds the user prompt with candidate context and output schema
function buildGenerationPrompt(resumeText: string, candidate: CandidateInfo): string {
  // Determine difficulty guidance based on years of experience
  const difficultyNote =
    candidate.experienceYears < 2
      ? "Beginner level: focus on conceptual and definitional questions."
      : candidate.experienceYears < 5
      ? "Intermediate level: mix of conceptual and applied scenario questions."
      : "Senior level: emphasise scenario-based, design, and trade-off questions.";

  return `Generate an assessment for the following candidate.

RESUME TEXT:
---
${resumeText.slice(0, 4000)}
---

CANDIDATE PROFILE:
- Name: ${candidate.name}
- Skills: ${candidate.skills.join(", ")}
- Years of Experience: ${candidate.experienceYears}
- Job Roles: ${candidate.jobRoles.join(", ")}
- Current Role: ${candidate.currentRole ?? "N/A"}

DIFFICULTY GUIDANCE: ${difficultyNote}

REQUIREMENTS:
- Generate 10 to 15 questions total
- 5 to 8 must be Multiple Choice Questions (MCQ) with exactly 4 options (A/B/C/D)
- 3 to 5 must be Short Answer/Essay questions requiring written explanation
- Every question must directly test the candidate's listed skills
- MCQs test technical knowledge; short answers test reasoning and depth
- Include a variety of topics based on the candidate's skill set

OUTPUT JSON SCHEMA (return ONLY this, no surrounding text):
{
  "questions": [
    {
      "id": "q1",
      "type": "mcq",
      "text": "Question text here?",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correctOption": "B",
      "topic": "React Hooks",
      "difficulty": "intermediate",
      "suggestedTimeSeconds": 90
    },
    {
      "id": "q2",
      "type": "short_answer",
      "text": "Question text here?",
      "rubric": "Award points for: mentioning X (3pts), explaining Y (4pts), providing example (3pts)",
      "topic": "System Design",
      "difficulty": "advanced",
      "suggestedTimeSeconds": 180
    }
  ]
}`;
}

// Calls GPT-4o with the candidate profile and returns a validated Question array
export async function generateQuestions(
  resumeText: string,
  candidate: CandidateInfo
): Promise<Question[]> {
  const client = getOpenAIClient();

  const response = await client.chat.completions.create({
    model: "gpt-4o", // use the full model for high-quality, tailored question generation
    temperature: 0.7, // moderate creativity — varied questions without being nonsensical
    response_format: { type: "json_object" }, // guarantee parseable JSON back
    max_tokens: 3000, // 15 questions with full detail fits comfortably in 3000 tokens
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildGenerationPrompt(resumeText, candidate) },
    ],
  });

  const content = response.choices[0].message.content ?? "{}";

  // Safely extract and parse the JSON block, even if GPT adds surrounding prose
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  const parsed = JSON.parse(jsonMatch?.[0] ?? '{"questions":[]}');

  const rawQuestions: Question[] = Array.isArray(parsed.questions) ? parsed.questions : [];

  // Validate each question has required fields and apply safe defaults
  return rawQuestions
    .filter((q) => q.id && q.type && q.text) // drop any malformed questions
    .map((q) => ({
      ...q,
      suggestedTimeSeconds: q.suggestedTimeSeconds ?? (q.type === "short_answer" ? 180 : 90),
    }));
}
