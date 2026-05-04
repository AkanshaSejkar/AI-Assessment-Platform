// Parses structured candidate information from raw resume text using GPT-4o-mini
// Uses a cheaper, faster model (gpt-4o-mini) since extraction is lower-stakes than question generation

import { getOpenAIClient } from "./openai";
import { CandidateInfo } from "@/types/assessment";

// System prompt telling GPT-4o-mini exactly what to extract and in what JSON shape
const SYSTEM_PROMPT = `You are a resume parser. Extract structured candidate information
from the provided resume text. Output ONLY valid JSON matching the exact schema provided.
Do not include any prose, markdown fences, or extra keys.`;

// User prompt with resume text and the expected JSON output schema
function buildPrompt(resumeText: string): string {
  return `RESUME TEXT:
---
${resumeText}
---

Extract the candidate's information and return ONLY this JSON structure:
{
  "name": "Full Name",
  "email": "email@example.com",
  "phone": "+1-555-0100",
  "skills": ["Skill1", "Skill2", "Skill3"],
  "jobRoles": ["Job Title 1", "Job Title 2"],
  "experienceYears": 4,
  "educationLevel": "Bachelor's",
  "currentRole": "Senior Engineer at Company",
  "summary": "One sentence summary of candidate profile"
}`;
}

// Calls GPT-4o-mini with the resume text and returns parsed CandidateInfo
// Falls back to a minimal object if parsing fails, so the upload flow doesn't break
export async function extractCandidateInfo(resumeText: string): Promise<CandidateInfo> {
  const client = getOpenAIClient();

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini", // cheaper model — sufficient for structured extraction
    temperature: 0, // zero temperature for deterministic, consistent extraction
    response_format: { type: "json_object" }, // forces valid JSON output
    max_tokens: 500, // candidate info is compact; 500 tokens is more than enough
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildPrompt(resumeText) },
    ],
  });

  const content = response.choices[0].message.content ?? "{}";

  try {
    // Extract JSON object even if there's unexpected surrounding text
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch?.[0] ?? "{}");

    // Return with safe defaults for any missing fields
    return {
      name: parsed.name ?? "Unknown Candidate",
      email: parsed.email ?? "",
      phone: parsed.phone,
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      jobRoles: Array.isArray(parsed.jobRoles) ? parsed.jobRoles : [],
      experienceYears: typeof parsed.experienceYears === "number" ? parsed.experienceYears : 0,
      educationLevel: parsed.educationLevel,
      currentRole: parsed.currentRole,
      summary: parsed.summary,
    };
  } catch {
    // If GPT-4o-mini returns malformed JSON, return a minimal fallback object
    // so the rest of the upload flow can still proceed
    return {
      name: "Unknown Candidate",
      email: "",
      skills: [],
      jobRoles: [],
      experienceYears: 0,
    };
  }
}
