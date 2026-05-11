import OpenAI from "openai";

export const OPENAI_MODEL = "gpt-5.4-mini";
export const OPENAI_MAX_TOKENS = 1000;

let openaiClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  openaiClient ??= new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  return openaiClient;
}
