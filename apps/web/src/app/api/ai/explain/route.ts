import { NextResponse, type NextRequest } from "next/server";

import { OPENAI_MAX_TOKENS, OPENAI_MODEL, getOpenAIClient } from "@/lib/claude/client";
import { buildExplainPrompt, type RecipeContext, type UserContext } from "@/lib/claude/prompts";
import type { Recipe } from "@/types/database";

import { checkRateLimit, logAiRequest, rateLimitErrorResponse } from "@/lib/utils/rate-limit";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";
import { normalizeUserContext } from "../_utils";

type ExplainRecipe = Pick<Recipe, "id" | "name_mn" | "calories" | "protein_g" | "carbs_g" | "fat_g" | "suitable_for" | "prep_minutes">;

type ExplainRequestBody = {
  recipe_id: string;
  user: UserContext;
};

function toRecipeContext(recipe: ExplainRecipe): RecipeContext {
  return {
    id: recipe.id,
    nameMn: recipe.name_mn,
    calories: recipe.calories,
    proteinG: recipe.protein_g,
    carbsG: recipe.carbs_g,
    fatG: recipe.fat_g,
    suitableFor: recipe.suitable_for,
    prepMinutes: recipe.prep_minutes,
  };
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const limit = await checkRateLimit(authUser.id, "/api/ai/explain");
  if (!limit.allowed) {
    return rateLimitErrorResponse(limit);
  }

  let body: Partial<ExplainRequestBody>;

  try {
    body = (await request.json()) as Partial<ExplainRequestBody>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const userContext = normalizeUserContext(body.user);

  if (!userContext || typeof body.recipe_id !== "string") {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const { data: recipeData } = await supabase
    .from("recipes")
    .select("id, name_mn, calories, protein_g, carbs_g, fat_g, suitable_for, prep_minutes")
    .eq("id", body.recipe_id)
    .eq("is_published", true)
    .maybeSingle();

  if (!recipeData) {
    return NextResponse.json({ error: "Жор олдсонгүй" }, { status: 404 });
  }

  try {
    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      max_completion_tokens: OPENAI_MAX_TOKENS,
      messages: [
        { role: "system", content: "Та Монгол хэлээр товч, ойлгомжтой тайлбарладаг хоол тэжээлийн зөвлөх." },
        { role: "user", content: buildExplainPrompt(toRecipeContext(recipeData as ExplainRecipe), userContext) },
      ],
    });
    const text = response.choices[0]?.message?.content ?? "";

    await logAiRequest(authUser.id, "/api/ai/explain");
    return NextResponse.json({ explanation: text });
  } catch {
    return NextResponse.json({ error: "Тайлбар үүсгэхэд алдаа гарлаа" }, { status: 500 });
  }
}
