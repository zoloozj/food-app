import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import type { MealType } from "@/types/database";

function isMealType(value: string | null): value is MealType {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function parseLimit(value: string | null): number {
  const parsed = Number.parseInt(value ?? "20", 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return 20;
  }

  return Math.min(parsed, 100);
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = request.nextUrl;
  const mealType = searchParams.get("meal_type");
  const suitableFor = searchParams.get("suitable_for");
  const limit = parseLimit(searchParams.get("limit"));

  let query = supabase
    .from("recipes")
    .select("id, name_mn, name_en, meal_type, calories, protein_g, carbs_g, fat_g, suitable_for, avoid_if, prep_minutes, difficulty, image_url, description_mn, instructions_mn", {
      count: "exact",
    })
    .eq("is_published", true)
    .order("view_count", { ascending: false })
    .limit(limit);

  if (isMealType(mealType)) {
    query = query.eq("meal_type", mealType);
  }

  if (suitableFor) {
    query = query.contains("suitable_for", [suitableFor]);
  }

  const { data: recipes, count, error } = await query;

  if (error) {
    return NextResponse.json({ error: "Жорууд авахад алдаа гарлаа" }, { status: 500 });
  }

  return NextResponse.json({ data: recipes ?? [], count: count ?? 0 });
}
