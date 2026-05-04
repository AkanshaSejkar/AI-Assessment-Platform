// Singleton OpenAI client — reused across all API route calls to avoid re-instantiation

import OpenAI from "openai";

// Module-level variable so the client is created once per server process
let client: OpenAI | null = null;

// Returns the shared OpenAI client, creating it on first call
export function getOpenAIClient(): OpenAI {
  if (!client) {
    // Reads OPENAI_API_KEY from process.env (set in .env.local)
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}
