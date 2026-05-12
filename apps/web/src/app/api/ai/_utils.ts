import type { UserContext } from "@/lib/claude/prompts";
import { logAiRequest } from "@/lib/utils/rate-limit";
import type { Goal } from "@/types/database";

function isGoal(value: unknown): value is Goal {
  return value === "lose_weight" || value === "gain_weight" || value === "maintain" || value === "fitness";
}

function toNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function normalizeUserContext(value: unknown): UserContext | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const user = value as Record<string, unknown>;

  return {
    age: toNumber(user.age, 0),
    weightKg: toNumber(user.weightKg, 0),
    heightCm: toNumber(user.heightCm, 0),
    goal: isGoal(user.goal) ? user.goal : "maintain",
    conditions: toStringArray(user.conditions),
    allergies: toStringArray(user.allergies),
    activityLevel: typeof user.activityLevel === "string" ? user.activityLevel : "medium",
    foodStyles: toStringArray(user.foodStyles),
  };
}

export async function safeLogAiRequest(userId: string, endpoint: string): Promise<void> {
  try {
    await logAiRequest(userId, endpoint);
  } catch {
    return;
  }
}
