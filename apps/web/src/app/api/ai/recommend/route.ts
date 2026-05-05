import { NextResponse, type NextRequest } from "next/server";

import { CLAUDE_MAX_TOKENS, CLAUDE_MODEL, getClaudeClient } from "@/lib/claude/client";
import { buildRecommendSystemPrompt, type UserContext } from "@/lib/claude/prompts";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import type { MealType, Recipe } from "@/types/database";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";
import { normalizeUserContext, safeLogAiRequest } from "../_utils";

type RecommendRecipe = Pick<
  Recipe,
  | "id"
  | "name_mn"
  | "calories"
  | "protein_g"
  | "carbs_g"
  | "fat_g"
  | "suitable_for"
  | "avoid_if"
  | "prep_minutes"
  | "description_mn"
>;

type RecommendRequestBody = {
  user: UserContext;
  meal_type: MealType;
};

type AIRecommendation = {
  recipe_id: string;
  reason: string;
  tip?: string;
};

function isMealType(value: unknown): value is MealType {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function extractJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start === -1 || end < start) {
    throw new Error("Response did not contain JSON");
  }

  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

function isRecommendationResponse(value: unknown): value is { recommended: AIRecommendation[] } {
  if (typeof value !== "object" || value === null || !("recommended" in value)) {
    return false;
  }

  const recommended = (value as { recommended: unknown }).recommended;
  return (
    Array.isArray(recommended) &&
    recommended.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { recipe_id?: unknown }).recipe_id === "string" &&
        typeof (item as { reason?: unknown }).reason === "string" &&
        (!("tip" in item) || typeof (item as { tip?: unknown }).tip === "string"),
    )
  );
}

function fallbackRecipes(recipes: RecommendRecipe[]): Array<RecommendRecipe & { reason: string; tip?: string }> {
  return recipes.map((recipe) => ({
    ...recipe,
    reason: "",
  }));
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  let body: Partial<RecommendRequestBody>;

  try {
    body = (await request.json()) as Partial<RecommendRequestBody>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const userContext = normalizeUserContext(body.user);

  if (!userContext || !isMealType(body.meal_type)) {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const rateLimit = await checkRateLimit(authUser.id);

  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Өдрийн хязгаарт хүрлээ", remaining: 0 }, { status: 429 });
  }

  let recipesQuery = supabase
    .from("recipes")
    .select("id, name_mn, calories, protein_g, carbs_g, fat_g, suitable_for, avoid_if, prep_minutes, description_mn")
    .eq("is_published", true)
    .eq("meal_type", body.meal_type);

  if (userContext.conditions.length > 0) {
    recipesQuery = recipesQuery.filter("avoid_if", "not.ov", `{${userContext.conditions.join(",")}}`);
  }

  const { data: recipesData } = await recipesQuery.limit(10);

  const recipes = (recipesData ?? []) as RecommendRecipe[];
  const recipesContext = recipes
    .map(
      (recipe) =>
        `ID: ${recipe.id} | ${recipe.name_mn} | ${recipe.calories}ккал | Уураг:${recipe.protein_g}г | Нүүрс ус:${recipe.carbs_g}г | Өөх:${recipe.fat_g}г`,
    )
    .join("\n");
  const systemPrompt = buildRecommendSystemPrompt(userContext);
  const userMessage = `Дараах хоолнуудаас хамгийн тохирох 3-г сонгоод яагаад тохирохыг тайлбарла:\n${recipesContext}\n\nJSON форматаар хариул:\n{"recommended":[{"recipe_id":"...","reason":"...","tip":"..."}]}`;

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

    if (!isRecommendationResponse(parsed)) {
      await safeLogAiRequest(authUser.id, "/api/ai/recommend");

      return NextResponse.json({
        recipes: fallbackRecipes(recipes),
        meal_type: body.meal_type,
        generated_at: new Date().toISOString(),
      });
    }

    const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
    const recommendedRecipes = parsed.recommended.flatMap((recommendation) => {
      const recipe = recipesById.get(recommendation.recipe_id);

      if (!recipe) {
        return [];
      }

      return [
        {
          ...recipe,
          reason: recommendation.reason,
          tip: recommendation.tip,
        },
      ];
    });

    await safeLogAiRequest(authUser.id, "/api/ai/recommend");

    return NextResponse.json({
      recipes: recommendedRecipes,
      meal_type: body.meal_type,
      generated_at: new Date().toISOString(),
    });
  } catch {
    await safeLogAiRequest(authUser.id, "/api/ai/recommend");

    return NextResponse.json({
      recipes: fallbackRecipes(recipes),
      meal_type: body.meal_type,
      generated_at: new Date().toISOString(),
    });
  }
}
