import { NextResponse, type NextRequest } from "next/server";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Recipe } from "@/types/database";

type RecipeDetail = Recipe & {
  recipe_ingredients: Array<{
    id: string;
    ingredient_id: string;
    amount: number;
    unit: string;
    notes_mn: string | null;
    sort_order: number;
    ingredients: {
      name_mn: string;
      is_allergen: boolean;
      store_section: string | null;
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
      id, ingredient_id, amount, unit, notes_mn, sort_order,
      ingredients(name_mn, is_allergen, store_section)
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
  const { recipe_ingredients, recipe_steps, ...baseRecipe } = recipe;
  const adminSupabase = await createAdminClient();

  await adminSupabase
    .from("recipes")
    .update({ view_count: (recipe.view_count ?? 0) + 1 })
    .eq("id", id);

  return NextResponse.json({
    ...baseRecipe,
    ingredients: recipe_ingredients
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        id: item.id,
        ingredient_id: item.ingredient_id,
        amount: Number(item.amount),
        unit: item.unit,
        ingredient_name: item.ingredients?.name_mn ?? "Орц",
        notes_mn: item.notes_mn,
        is_allergen: item.ingredients?.is_allergen ?? false,
        store_section: item.ingredients?.store_section ?? null,
      })),
    steps: recipe_steps
      .slice()
      .sort((a, b) => a.step_number - b.step_number)
      .map((step) => ({
        step_number: step.step_number,
        instruction_mn: step.instruction_mn,
        duration_minutes: step.duration_minutes,
      })),
  });
}
