import { NextResponse, type NextRequest } from "next/server";

import { CLAUDE_MAX_TOKENS, CLAUDE_MODEL, getClaudeClient } from "@/lib/claude/client";
import type { Recipe } from "@/types/database";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";
import { safeLogAiRequest } from "../_utils";

type FridgeRequestBody = {
  ingredients: string[];
  user?: { allergies?: string[] };
};

type AiSuggestion = {
  name: string;
  instructions: string;
  why_works: string;
};

type FridgeResponse = {
  matched_recipes: Recipe[];
  ai_suggestions: AiSuggestion[];
  match_quality: "high" | "medium" | "low";
};

type RecipeRow = Recipe & {
  recipe_ingredients: { ingredient: { name_mn: string } | null }[];
};

function normalizeText(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, "");
}

function isIngredientMatch(ingredientName: string, userIngredients: string[]): boolean {
  const normalized = normalizeText(ingredientName);
  return userIngredients.some((userIng) => {
    const normUser = normalizeText(userIng);
    return normalized.includes(normUser) || normUser.includes(normalized);
  });
}

function extractJsonArray(text: string): unknown {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end < start) throw new Error("No JSON array in response");
  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

function isAiSuggestionsArray(value: unknown): value is AiSuggestion[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as Record<string, unknown>).name === "string" &&
      typeof (item as Record<string, unknown>).instructions === "string" &&
      typeof (item as Record<string, unknown>).why_works === "string",
  );
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  let body: Partial<FridgeRequestBody>;
  try {
    body = (await request.json()) as Partial<FridgeRequestBody>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const ingredients = Array.isArray(body.ingredients)
    ? body.ingredients.filter((i): i is string => typeof i === "string" && i.trim().length > 0)
    : [];

  if (ingredients.length === 0) {
    return NextResponse.json({ error: "Орц оруулна уу" }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("subscription_tier")
    .eq("id", authUser.id)
    .maybeSingle();

  if (profile?.subscription_tier !== "pro") {
    return NextResponse.json({ error: "Pro эрх шаардлагатай" }, { status: 403 });
  }

  const { data: recipesData } = await supabase
    .from("recipes")
    .select(
      `id, name_mn, name_en, meal_type, calories, protein_g, carbs_g, fat_g,
       prep_minutes, difficulty, image_url, description_mn, suitable_for, avoid_if,
       recipe_ingredients ( ingredient:ingredients ( name_mn ) )`,
    )
    .eq("is_published", true)
    .limit(200);

  const recipes = (recipesData ?? []) as unknown as RecipeRow[];

  // Score each recipe by what fraction of its ingredients the user has
  const scored = recipes
    .map((recipe) => {
      const recipeIngredients = recipe.recipe_ingredients
        .map((ri) => ri.ingredient?.name_mn ?? "")
        .filter(Boolean);
      const totalCount = recipeIngredients.length;
      if (totalCount === 0) return null;
      const matchCount = recipeIngredients.filter((name) => isIngredientMatch(name, ingredients)).length;
      const ratio = matchCount / totalCount;
      return { recipe, matchCount, totalCount, ratio };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null && entry.ratio >= 0.8)
    .sort((a, b) => b.ratio - a.ratio || b.matchCount - a.matchCount);

  const matchedRecipes: Recipe[] = scored.slice(0, 5).map(({ recipe }) => {
    const { recipe_ingredients: _ri, ...rest } = recipe as RecipeRow & { recipe_ingredients: unknown };
    return rest as unknown as Recipe;
  });

  let aiSuggestions: AiSuggestion[] = [];
  const matchQuality: FridgeResponse["match_quality"] =
    matchedRecipes.length >= 3 ? "high" : matchedRecipes.length > 0 ? "medium" : "low";

  // Only call AI when DB finds nothing — saves tokens
  if (matchedRecipes.length === 0) {
    try {
      const openai = getClaudeClient();
      const allergies = Array.isArray(body.user?.allergies)
        ? (body.user.allergies as string[]).filter((a): a is string => typeof a === "string")
        : [];
      const allergyNote =
        allergies.length > 0 ? `Харшил: ${allergies.join(", ")} — эдгээрийг ашиглахгүй.` : "";

      const systemPrompt = [
        "Та Монгол хоолны мэргэжлийн тогооч.",
        "ХАТУУ ДҮРЭМ: Зөвхөн хэрэглэгчийн өгсөн орцуудаас ашиглан хийж болох хоолыг санал болго.",
        "Жагсаалтаас гадуур нэмэлт орц ашиглахгүй. Бусад орц нэмж болохгүй.",
        allergyNote,
      ]
        .filter(Boolean)
        .join("\n");

      const userMessage = [
        `Миний байгаа орцууд: ${ingredients.join(", ")}`,
        "Зөвхөн эдгээр орцоор хийж болох 1-3 Монгол хоолыг санал болго.",
        'JSON форматаар хариул: [{"name":"...","instructions":"...","why_works":"..."}]',
        "Тохирох хоол байхгүй бол хоосон массив буцаа: []",
      ].join("\n");

      const response = await openai.chat.completions.create({
        model: CLAUDE_MODEL,
        max_completion_tokens: CLAUDE_MAX_TOKENS,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      });

      const text = response.choices[0]?.message?.content ?? "";
      const parsed = extractJsonArray(text);
      if (isAiSuggestionsArray(parsed)) {
        aiSuggestions = parsed.slice(0, 3);
      }

      await safeLogAiRequest(authUser.id, "/api/ai/fridge");
    } catch {
      // AI failure is non-fatal — return empty suggestions
    }
  }

  return NextResponse.json({
    matched_recipes: matchedRecipes,
    ai_suggestions: aiSuggestions,
    match_quality: matchQuality,
  } satisfies FridgeResponse);
}
