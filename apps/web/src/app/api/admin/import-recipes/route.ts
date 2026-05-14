import { NextResponse, type NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { GeneratedRecipe, ImportRecipesRequest, RecipeCategory } from "@/types/generator";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

type IngredientCategory = "meat" | "vegetable" | "dairy" | "grain" | "fruit" | "spice" | "oil" | "other";
type RecipeInsert = Database["public"]["Tables"]["recipes"]["Insert"];
type IngredientInsert = Database["public"]["Tables"]["ingredients"]["Insert"];
type RecipeIngredientInsert = Database["public"]["Tables"]["recipe_ingredients"]["Insert"];

function isRecipeCategory(value: unknown): value is RecipeCategory {
  return (
    value === "mongol" ||
    value === "vegan" ||
    value === "vegetarian" ||
    value === "italian" ||
    value === "asian" ||
    value === "indian" ||
    value === "fitness" ||
    value === "kids" ||
    value === "world" ||
    value === "pastry" ||
    value === "drinks"
  );
}

const UNIT_TO_CATEGORY: Record<string, IngredientCategory> = {
  мл: "oil",
  л: "oil",
};

function guessCategory(name: string, unit: string): IngredientCategory {
  if (UNIT_TO_CATEGORY[unit]) return UNIT_TO_CATEGORY[unit];
  const lower = name.toLowerCase();
  if (/мах|минж|тахиа|загас|хонь|гахай|үхэр/.test(lower)) return "meat";
  if (/сүү|тараг|бяслаг|өндөг|цөцгий/.test(lower)) return "dairy";
  if (/гурил|будаа|тал|хулуу|тэмс|цагаан будаа/.test(lower)) return "grain";
  if (/сонгино|лууван|байцаа|нимбэг|манго|алим|улаан лооль/.test(lower)) return "vegetable";
  if (/давс|чинжүү|хаш|зира|куркум|усны өндөр/.test(lower)) return "spice";
  if (/тос|нарийн тос|ургамлын тос/.test(lower)) return "oil";
  return "other";
}

function getCategoryAvoidIf(categories: string[]): string[] {
  const avoidMap: Record<string, string[]> = {
    vegan: ['contains_dairy', 'contains_meat', 'contains_eggs', 'contains_fish'],
    vegetarian: ['contains_meat', 'contains_fish'],
  };
  const result = new Set<string>();
  categories.forEach(c => { avoidMap[c]?.forEach(v => result.add(v)); });
  return Array.from(result);
}

function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase());
}

function isGeneratedRecipe(value: unknown): value is GeneratedRecipe {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return typeof r.name_mn === "string" && r.name_mn.trim().length > 0;
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Admin эрх шаардлагатай" }, { status: 403 });
  }

  let body: Partial<ImportRecipesRequest>;

  try {
    body = (await request.json()) as Partial<ImportRecipesRequest>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  if (!Array.isArray(body.recipes) || body.recipes.length === 0) {
    return NextResponse.json({ error: "Жор байхгүй байна" }, { status: 400 });
  }

  const recipes = body.recipes.filter(isGeneratedRecipe);
  const adminSupabase = await createAdminClient();
  let imported = 0;
  let skipped = 0;

  for (const recipe of recipes) {
    const { count: existing } = await adminSupabase
      .from("recipes")
      .select("id", { count: "exact", head: true })
      .eq("name_mn", recipe.name_mn);

    if ((existing ?? 0) > 0) {
      skipped++;
      continue;
    }

    // Infer categories from suitable_for to merge avoid_if values
    const inferredCategories = recipe.suitable_for.filter(s => ['vegan', 'vegetarian'].includes(s));
    const categoryAvoidIf = getCategoryAvoidIf(inferredCategories);
    const mergedAvoidIf = Array.from(new Set([...recipe.avoid_if, ...categoryAvoidIf]));

    const recipeInsert: RecipeInsert = {
      name_mn: recipe.name_mn,
      name_en: recipe.name_en || null,
      category: isRecipeCategory(recipe.category) ? recipe.category : "mongol",
      categories: Array.isArray(recipe.categories) && recipe.categories.length > 0
        ? recipe.categories.filter(isRecipeCategory) as RecipeCategory[]
        : [isRecipeCategory(recipe.category) ? recipe.category : "mongol" as RecipeCategory],
      meal_type: recipe.meal_type,
      calories: Math.max(0, Math.round(recipe.calories)),
      protein_g: Math.max(0, recipe.protein_g),
      carbs_g: Math.max(0, recipe.carbs_g),
      fat_g: Math.max(0, recipe.fat_g),
      suitable_for: recipe.suitable_for,
      avoid_if: mergedAvoidIf,
      prep_minutes: Math.max(1, recipe.prep_minutes),
      difficulty: recipe.difficulty,
      description_mn: recipe.description_mn || null,
      instructions_mn: recipe.instructions_mn || null,
      is_published: false,
      image_url: null,
      view_count: 0,
    };

    const { data: insertedRecipe, error: recipeError } = await adminSupabase
      .from("recipes")
      .insert(recipeInsert)
      .select("id")
      .single();

    if (recipeError || !insertedRecipe) {
      skipped++;
      continue;
    }

    const recipeId = insertedRecipe.id;

    for (let sortOrder = 0; sortOrder < recipe.ingredients.length; sortOrder++) {
      const ing = recipe.ingredients[sortOrder];
      if (!ing) continue;

      let ingredientId: string;

      const { data: existingIngredient } = await adminSupabase
        .from("ingredients")
        .select("id")
        .eq("name_mn", ing.name_mn)
        .maybeSingle();

      if (existingIngredient) {
        ingredientId = existingIngredient.id;
      } else {
        const category = guessCategory(ing.name_mn, ing.unit);
        const ingredientInsert: IngredientInsert = {
          name_mn: ing.name_mn,
          name_en: null,
          category,
          calories_per_100g: 0,
          protein_per_100g: 0,
          carbs_per_100g: 0,
          fat_per_100g: 0,
          is_allergen: false,
          store_section: null,
        };

        const { data: newIngredient, error: ingError } = await adminSupabase
          .from("ingredients")
          .insert(ingredientInsert)
          .select("id")
          .single();

        if (ingError || !newIngredient) continue;
        ingredientId = newIngredient.id;
      }

      const recipeIngredientInsert: RecipeIngredientInsert = {
        recipe_id: recipeId,
        ingredient_id: ingredientId,
        amount: Math.max(0.01, ing.amount),
        unit: ing.unit || "г",
        notes_mn: null,
        sort_order: sortOrder,
      };

      await adminSupabase.from("recipe_ingredients").insert(recipeIngredientInsert);
    }

    imported++;
  }

  return NextResponse.json({ imported, skipped });
}
