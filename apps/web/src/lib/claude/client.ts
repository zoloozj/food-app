import Anthropic from "@anthropic-ai/sdk";

export const CLAUDE_MODEL = "claude-sonnet-4-20250514";
export const CLAUDE_MAX_TOKENS = 1000;

let claudeClient: Anthropic | null = null;

export function getClaudeClient(): Anthropic {
  claudeClient ??= new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  return claudeClient;
}
