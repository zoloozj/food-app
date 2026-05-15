import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import type { MealType } from "@/types/database";

type RecipeSort = "latest" | "popular" | "random";

const RECIPE_SELECT =
  "id, name_mn, name_en, category, categories, meal_type, calories, protein_g, carbs_g, fat_g, suitable_for, avoid_if, prep_minutes, difficulty, image_url, description_mn, instructions_mn, view_count, created_at";
const CATEGORY_VALUES = new Set([
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "fitness",
  "vegan",
  "vegetarian",
  "kids",
  "world",
  "mongol",
  "pastry",
  "drinks",
]);

function isMealType(value: string | null): value is MealType {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function parseLimit(value: string | null): number {
  const parsed = Number.parseInt(value ?? "5", 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return 5;
  }

  return Math.min(parsed, 100);
}

function parseSort(value: string | null): RecipeSort {
  if (value === "latest" || value === "popular" || value === "random") {
    return value;
  }

  return "popular";
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = request.nextUrl;
  const mealType = searchParams.get("meal_type");
  const category = searchParams.get("category");
  const suitableFor = searchParams.get("suitable_for");
  const q = searchParams.get("q")?.trim() || null;
  const limit = parseLimit(searchParams.get("limit"));
  const sort = parseSort(searchParams.get("sort"));
  const fallback = searchParams.get("fallback") !== "false";

  const buildQuery = () => {
    let query = supabase
      .from("recipes")
      .select(RECIPE_SELECT)
      .eq("is_published", true)
      .limit(limit);

    if (q) {
      query = query.or(`name_mn.ilike.%${q}%,name_en.ilike.%${q}%,description_mn.ilike.%${q}%`);
    }

    if (suitableFor) {
      query = query.contains("suitable_for", [suitableFor]);
    }

    if (category && CATEGORY_VALUES.has(category)) {
      if (isMealType(category)) {
        query = query.eq("meal_type", category);
      } else {
        query = query.contains("categories", [category]);
      }
    }

    if (sort === "latest") {
      query = query.order("created_at", { ascending: false });
    } else if (sort === "popular") {
      query = query.order("view_count", { ascending: false });
    } else {
      query = query.order("id", { ascending: false });
    }

    return query;
  };

  let recipes: unknown[] = [];

  if (isMealType(mealType) && !category) {
    const { data, error } = await buildQuery().eq("meal_type", mealType);

    if (error) {
      return NextResponse.json({ error: "Жорууд авахад алдаа гарлаа" }, { status: 500 });
    }

    recipes = data ?? [];
  } else {
    const { data, error } = await buildQuery();

    if (error) {
      return NextResponse.json({ error: "Жорууд авахад алдаа гарлаа" }, { status: 500 });
    }

    recipes = data ?? [];
  }

  if (fallback && recipes.length < 3 && isMealType(mealType) && !category) {
    const { data, error } = await buildQuery();

    if (error) {
      return NextResponse.json({ error: "Жорууд авахад алдаа гарлаа" }, { status: 500 });
    }

    recipes = data ?? [];
  }

  if (fallback && recipes.length < 3 && !category && !suitableFor) {
    const { data, error } = await supabase
      .from("recipes")
      .select(RECIPE_SELECT)
      .eq("is_published", true)
      .order("id", { ascending: true })
      .limit(limit);

    if (error) {
      return NextResponse.json({ error: "Жорууд авахад алдаа гарлаа" }, { status: 500 });
    }

    recipes = data ?? [];
  }

  return NextResponse.json({
    recipes,
    data: recipes,
    count: recipes.length,
  });
}
