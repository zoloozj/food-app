import { NextResponse, type NextRequest } from "next/server";

import { OPENAI_MAX_TOKENS, OPENAI_MODEL, getOpenAIClient } from "@/lib/claude/client";
import { buildRecommendSystemPrompt, type UserContext } from "@/lib/claude/prompts";
import type { MealPlan, MealType, Recipe, StoredPlanDay } from "@/types/database";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";
import { checkRateLimit, logAiRequest, rateLimitErrorResponse } from "@/lib/utils/rate-limit";

import { normalizeUserContext } from "../_utils";

type MealPlanRequestBody = {
  user: UserContext;
  days: number;
  force_regenerate?: boolean;
};

type MealPlanRecipe = Pick<Recipe, "id" | "name_mn" | "meal_type" | "calories" | "protein_g" | "carbs_g" | "fat_g" | "prep_minutes">;

// ─── JSON helpers ──────────────────────────────────────────────────────────────

function extractJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) throw new Error("Response did not contain JSON");
  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

function isStoredPlanDay(value: unknown): value is StoredPlanDay {
  if (typeof value !== "object" || value === null) return false;
  const day = value as Record<string, unknown>;
  if (typeof day.date !== "string" || typeof day.total_calories !== "number") return false;
  for (const key of ["breakfast", "lunch", "dinner"] as const) {
    const meal = day[key] as Record<string, unknown> | undefined;
    if (!meal || typeof meal.recipe_id !== "string" || typeof meal.reason !== "string") return false;
  }
  return true;
}

function isPlanResponse(value: unknown): value is { plan: StoredPlanDay[] } {
  if (typeof value !== "object" || value === null || !("plan" in value)) return false;
  const plan = (value as { plan: unknown }).plan;
  return Array.isArray(plan) && plan.every(isStoredPlanDay);
}

// ─── Formatting helpers ─────────────────────────────────────────────────────────

function mealTypeLabel(mealType: MealType): string {
  return ({ breakfast: "өглөө", lunch: "өдөр", dinner: "орой", snack: "зууш" } satisfies Record<MealType, string>)[mealType];
}

function buildRecipesContext(recipes: MealPlanRecipe[]): string {
  const mealTypes = ["breakfast", "lunch", "dinner"] satisfies MealType[];
  return mealTypes
    .map((mealType) => {
      const items = recipes
        .filter((r) => r.meal_type === mealType)
        .map((r) => `ID: ${r.id} | ${r.name_mn} | ${r.calories}ккал | Уураг:${r.protein_g}г | Нүүрс ус:${r.carbs_g}г | Өөх:${r.fat_g}г`)
        .join("\n");
      return `${mealTypeLabel(mealType)}:\n${items}`;
    })
    .join("\n\n");
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

// ─── AI call for one chunk of days ─────────────────────────────────────────────

async function generateChunk(
  systemPrompt: string,
  recipesContext: string,
  startDate: string,
  chunkDays: number,
  usedRecipeIds: string[],
): Promise<StoredPlanDay[]> {
  const openai = getOpenAIClient();

  const avoidNote =
    usedRecipeIds.length > 0
      ? `\nӨмнөх 7 хоногт ашигласан жорыг давтахаас аль болох зайлсхий. Ашигласан ID-ууд:\n${usedRecipeIds.join(", ")}`
      : "";

  const userMessage = [
    `${startDate}-аас эхлэн ${chunkDays} хоногийн хоолны дэглэм гарга.`,
    "Өдөр бүр өглөө, өдөр, орой гэсэн 3 хоол.",
    "Дараах хоолнуудаас сонго:\n" + recipesContext,
    avoidNote,
    `JSON форматаар хариул:`,
    `{"plan":[{"date":"${startDate}","breakfast":{"recipe_id":"...","reason":"..."},"lunch":{"recipe_id":"...","reason":"..."},"dinner":{"recipe_id":"...","reason":"..."},"total_calories":0}]}`,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await openai.chat.completions.create({
    model: OPENAI_MODEL,
    max_completion_tokens: OPENAI_MAX_TOKENS,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  });

  const text = response.choices[0]?.message?.content ?? "";
  const parsed = extractJsonObject(text);
  if (!isPlanResponse(parsed)) throw new Error("Invalid plan structure");
  return parsed.plan;
}

// ─── Main handler ───────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const limit = await checkRateLimit(authUser.id, "/api/ai/meal-plan");
  if (!limit.allowed) {
    return rateLimitErrorResponse(limit);
  }

  let body: Partial<MealPlanRequestBody>;
  try {
    body = (await request.json()) as Partial<MealPlanRequestBody>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const userContext = normalizeUserContext(body.user);
  const days = body.days === 30 ? 30 : 7;

  if (!userContext) {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("goal")
    .eq("id", authUser.id)
    .maybeSingle();

  // ── Cache: return existing active plan unless force_regenerate ──────────────
  if (!body.force_regenerate) {
    const today = new Date().toISOString().slice(0, 10);
    const { data: cached } = await supabase
      .from("meal_plans")
      .select("*")
      .eq("user_id", authUser.id)
      .eq("is_active", true)
      .eq("days", days)
      .gte("expires_at", today)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (cached) {
      return NextResponse.json({ meal_plan: cached as MealPlan, cached: true });
    }
  }

  // ── Generate new plan ────────────────────────────────────────────────────────
  const { data: recipesData } = await supabase
    .from("recipes")
    .select("id, name_mn, meal_type, calories, protein_g, carbs_g, fat_g, prep_minutes")
    .eq("is_published", true)
    .in("meal_type", ["breakfast", "lunch", "dinner"])
    .limit(80);

  const recipes = (recipesData ?? []) as MealPlanRecipe[];
  const recipesContext = buildRecipesContext(recipes);
  const systemPrompt = buildRecommendSystemPrompt(userContext);

  const today = new Date().toISOString().slice(0, 10);
  const chunkSize = 7;
  const chunks = Math.ceil(days / chunkSize);
  let allDays: StoredPlanDay[] = [];
  const usedIds: string[] = [];

  for (let i = 0; i < chunks; i++) {
    const remainingDays = days - i * chunkSize;
    const currentChunkSize = Math.min(chunkSize, remainingDays);
    const startDate = addDays(today, i * chunkSize);

    // Collect used recipe IDs from previous chunks to avoid repetition
    const chunkIds = allDays.flatMap((d) => [d.breakfast.recipe_id, d.lunch.recipe_id, d.dinner.recipe_id]);
    chunkIds.forEach((id) => {
      if (!usedIds.includes(id)) usedIds.push(id);
    });

    let chunkDays: StoredPlanDay[];
    try {
      chunkDays = await generateChunk(systemPrompt, recipesContext, startDate, currentChunkSize, usedIds);
    } catch {
      return NextResponse.json({ error: "Хоолны төлөвлөгөө үүсгэхэд алдаа гарлаа" }, { status: 500 });
    }

    allDays = allDays.concat(chunkDays);
  }

  // ── Persist to DB ────────────────────────────────────────────────────────────
  const expiresAt = addDays(today, days);
  const totalMeals = allDays.length * 3;

  const { data: savedPlan, error: insertError } = await supabase
    .from("meal_plans")
    .insert({
      user_id: authUser.id,
      name_mn: days === 30 ? "30 хоногийн дэглэм" : "7 хоногийн дэглэм",
      days,
      goal: (profile?.goal as MealPlan["goal"]) ?? null,
      plan: allDays as unknown as MealPlan["plan"],
      is_active: true,
      starts_at: today,
      expires_at: expiresAt,
      generated_at: new Date().toISOString(),
      generated_by_ai: true,
      meals_completed: 0,
      total_meals: totalMeals,
    })
    .select()
    .single();

  if (insertError || !savedPlan) {
    return NextResponse.json({ error: "Дэглэм хадгалахад алдаа гарлаа" }, { status: 500 });
  }

  // ── Create per-meal log rows ─────────────────────────────────────────────────
  const logRows = allDays.flatMap((day) =>
    (["breakfast", "lunch", "dinner"] as const).map((mealType) => ({
      meal_plan_id: savedPlan.id,
      user_id: authUser.id,
      recipe_id: day[mealType].recipe_id || null,
      meal_type: mealType as MealType,
      scheduled_date: day.date,
      is_completed: false,
      completed_at: null,
      rating: null,
      notes: null,
    })),
  );

  await supabase.from("meal_plan_logs").insert(logRows);

  await logAiRequest(authUser.id, "/api/ai/meal-plan");
  return NextResponse.json({ meal_plan: savedPlan, cached: false });
}
