import OpenAI from "openai";

export const CLAUDE_MODEL = "gpt-5.4-mini";
export const CLAUDE_MAX_TOKENS = 1000;

let openaiClient: OpenAI | null = null;

export function getClaudeClient(): OpenAI {
  openaiClient ??= new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  return openaiClient;
}
