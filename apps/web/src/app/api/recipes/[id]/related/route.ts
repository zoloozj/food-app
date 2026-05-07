import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import type { MealType, Recipe } from "@/types/database";

type RouteContext = { params: Promise<{ id: string }> };

type RecipeEmbeddingRow = {
  id: string;
  embedding: string | number[] | null;
};

type RpcSearchResult = {
  id: string;
  name_mn: string;
  meal_type: MealType;
  calories: number;
  suitable_for: string[];
  similarity: number;
};

type SearchRecipesRpc = (
  fn: "search_recipes_by_embedding",
  args: { query_embedding: number[]; match_count: number; filter_meal_type: string | null },
) => Promise<{ data: RpcSearchResult[] | null; error: { message: string } | null }>;

type RelatedRecipe = Pick<
  Recipe,
  | "id"
  | "name_mn"
  | "name_en"
  | "meal_type"
  | "calories"
  | "protein_g"
  | "carbs_g"
  | "fat_g"
  | "suitable_for"
  | "avoid_if"
  | "prep_minutes"
  | "difficulty"
  | "image_url"
  | "description_mn"
  | "instructions_mn"
>;

function parseEmbedding(value: string | number[] | null): number[] | null {
  if (Array.isArray(value)) {
    return value.every((item) => typeof item === "number") ? value : null;
  }

  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "number")) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createClient();

  const { data: recipeData, error: recipeError } = await supabase
    .from("recipes")
    .select("id, embedding")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (recipeError || !recipeData) {
    return NextResponse.json({ error: "Жор олдсонгүй" }, { status: 404 });
  }

  const recipe = recipeData as unknown as RecipeEmbeddingRow;
  const embedding = parseEmbedding(recipe.embedding);
  if (!embedding) {
    return NextResponse.json({ data: [] });
  }

  const rpc = supabase.rpc.bind(supabase) as unknown as SearchRecipesRpc;
  const { data: matches, error: searchError } = await rpc("search_recipes_by_embedding", {
    query_embedding: embedding,
    match_count: 6,
    filter_meal_type: null,
  });

  if (searchError) {
    return NextResponse.json({ error: "Ижил жор хайхад алдаа гарлаа" }, { status: 500 });
  }

  const ids = (matches ?? []).map((match) => match.id).filter((matchId) => matchId !== id).slice(0, 5);
  if (ids.length === 0) {
    return NextResponse.json({ data: [] });
  }

  const { data: recipes, error: recipesError } = await supabase
    .from("recipes")
    .select(
      "id, name_mn, name_en, meal_type, calories, protein_g, carbs_g, fat_g, suitable_for, avoid_if, prep_minutes, difficulty, image_url, description_mn, instructions_mn",
    )
    .in("id", ids)
    .eq("is_published", true);

  if (recipesError) {
    return NextResponse.json({ error: "Ижил жор татахад алдаа гарлаа" }, { status: 500 });
  }

  const recipeMap = new Map((recipes ?? []).map((item) => [item.id, item as RelatedRecipe]));
  const ordered = ids.flatMap((relatedId) => {
    const item = recipeMap.get(relatedId);
    return item ? [item] : [];
  });

  return NextResponse.json({ data: ordered });
}
