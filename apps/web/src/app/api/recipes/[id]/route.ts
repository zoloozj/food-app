import { NextResponse, type NextRequest } from "next/server";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Recipe } from "@/types/database";

type RecipeDetail = Recipe & {
  recipe_ingredients: Array<{
    amount: number;
    unit: string;
    notes_mn: string | null;
    ingredients: {
      name_mn: string;
      calories_per_100g: number;
    } | null;
  }>;
  recipe_steps: Array<{
    step_number: number;
    instruction_mn: string;
    duration_minutes: number | null;
  }>;
};

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      `
    *,
    recipe_ingredients(
      amount, unit, notes_mn,
      ingredients(name_mn, calories_per_100g)
    ),
    recipe_steps(step_number, instruction_mn, duration_minutes)
  `,
    )
    .eq("id", id)
    .eq("is_published", true)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Жор олдсонгүй" }, { status: 404 });
  }

  const recipe = data as unknown as RecipeDetail;
  const adminSupabase = await createAdminClient();

  await adminSupabase
    .from("recipes")
    .update({ view_count: (recipe.view_count ?? 0) + 1 })
    .eq("id", id);

  return NextResponse.json(recipe);
}
