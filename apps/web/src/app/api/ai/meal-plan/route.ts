import { NextResponse, type NextRequest } from "next/server";

import { CLAUDE_MAX_TOKENS, CLAUDE_MODEL, getClaudeClient } from "@/lib/claude/client";
import { buildRecommendSystemPrompt, type UserContext } from "@/lib/claude/prompts";
import type { MealType, Recipe } from "@/types/database";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";
import { normalizeUserContext } from "../_utils";

type MealPlanRecipe = Pick<Recipe, "id" | "name_mn" | "meal_type" | "calories" | "protein_g" | "carbs_g" | "fat_g" | "prep_minutes">;

type MealPlanRequestBody = {
  user: UserContext;
  days: number;
};

type PlannedMeal = {
  recipe_id: string;
  reason: string;
};

type PlanDay = {
  date: string;
  breakfast: PlannedMeal;
  lunch: PlannedMeal;
  dinner: PlannedMeal;
  total_calories: number;
};

function extractJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start === -1 || end < start) {
    throw new Error("Response did not contain JSON");
  }

  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

function isPlannedMeal(value: unknown): value is PlannedMeal {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const meal = value as { recipe_id?: unknown; reason?: unknown };
  return typeof meal.recipe_id === "string" && typeof meal.reason === "string";
}

function isPlanResponse(value: unknown): value is { plan: PlanDay[] } {
  if (typeof value !== "object" || value === null || !("plan" in value)) {
    return false;
  }

  const plan = (value as { plan: unknown }).plan;
  return (
    Array.isArray(plan) &&
    plan.every((day) => {
      if (typeof day !== "object" || day === null) {
        return false;
      }

      const item = day as {
        date?: unknown;
        breakfast?: unknown;
        lunch?: unknown;
        dinner?: unknown;
        total_calories?: unknown;
      };

      return (
        typeof item.date === "string" &&
        isPlannedMeal(item.breakfast) &&
        isPlannedMeal(item.lunch) &&
        isPlannedMeal(item.dinner) &&
        typeof item.total_calories === "number"
      );
    })
  );
}

function mealTypeLabel(mealType: MealType): string {
  const labels = {
    breakfast: "өглөө",
    lunch: "өдөр",
    dinner: "орой",
    snack: "зууш",
  } satisfies Record<MealType, string>;

  return labels[mealType];
}

function buildRecipesContext(recipes: MealPlanRecipe[]): string {
  const mealTypes = ["breakfast", "lunch", "dinner"] satisfies MealType[];

  return mealTypes
    .map((mealType) => {
      const items = recipes
        .filter((recipe) => recipe.meal_type === mealType)
        .map(
          (recipe) =>
            `ID: ${recipe.id} | ${recipe.name_mn} | ${recipe.calories}ккал | Уураг:${recipe.protein_g}г | Нүүрс ус:${recipe.carbs_g}г | Өөх:${recipe.fat_g}г`,
        )
        .join("\n");

      return `${mealTypeLabel(mealType)}:\n${items}`;
    })
    .join("\n\n");
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  let body: Partial<MealPlanRequestBody>;

  try {
    body = (await request.json()) as Partial<MealPlanRequestBody>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const userContext = normalizeUserContext(body.user);

  if (!userContext || typeof body.days !== "number" || !Number.isInteger(body.days) || body.days < 1 || body.days > 7) {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const { data: profile } = await supabase.from("user_profiles").select("subscription_tier").eq("id", authUser.id).maybeSingle();

  if (profile?.subscription_tier !== "pro") {
    return NextResponse.json({ error: "Pro эрх шаардлагатай" }, { status: 403 });
  }

  const { data: recipesData } = await supabase
    .from("recipes")
    .select("id, name_mn, meal_type, calories, protein_g, carbs_g, fat_g, prep_minutes")
    .eq("is_published", true)
    .in("meal_type", ["breakfast", "lunch", "dinner"])
    .limit(80);
  const recipes = (recipesData ?? []) as MealPlanRecipe[];
  const recipesContext = buildRecipesContext(recipes);
  const systemPrompt = buildRecommendSystemPrompt(userContext);
  const userMessage = `${body.days} хоногийн хоолны дэглэм гарга. Өдөр бүр өглөө, өдөр, орой гэсэн 3 хоол.
Дараах хоолнуудаас сонго:\n${recipesContext}
JSON форматаар хариул:
{"plan":[{"date":"2026-05-01","breakfast":{"recipe_id":"...","reason":"..."},"lunch":{"recipe_id":"...","reason":"..."},"dinner":{"recipe_id":"...","reason":"..."},"total_calories":0}]}`;

  try {
    const openai = getClaudeClient();
    const response = await openai.chat.completions.create({
      model: CLAUDE_MODEL,
      max_completion_tokens: CLAUDE_MAX_TOKENS,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
    });
    const text = response.choices[0]?.message?.content ?? "";
    const parsed = extractJsonObject(text);

    if (!isPlanResponse(parsed)) {
      return NextResponse.json({ error: "Хоолны төлөвлөгөө үүсгэхэд алдаа гарлаа" }, { status: 500 });
    }

    return NextResponse.json({
      plan: parsed.plan,
      days: body.days,
      generated_at: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Хоолны төлөвлөгөө үүсгэхэд алдаа гарлаа" }, { status: 500 });
  }
}
