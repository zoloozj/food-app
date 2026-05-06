import { NextResponse, type NextRequest } from "next/server";

import type { MealType } from "@/types/database";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

type LogMealBody = {
  recipe_id?: unknown;
  meal_type?: unknown;
  portion_size?: unknown;
  rating?: unknown;
  notes?: unknown;
};

function isMealType(value: unknown): value is MealType {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function parsePortion(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return 1;
  }
  return Math.min(20, value);
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  let body: LogMealBody;
  try {
    body = (await request.json()) as LogMealBody;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  if (typeof body.recipe_id !== "string" || !isMealType(body.meal_type)) {
    return NextResponse.json({ error: "Хүсэлт дутуу байна" }, { status: 400 });
  }

  const rating = typeof body.rating === "number" && body.rating >= 1 && body.rating <= 5 ? body.rating : null;
  const notes = typeof body.notes === "string" ? body.notes : null;

  const { data, error } = await supabase
    .from("meal_logs")
    .insert({
      user_id: authUser.id,
      recipe_id: body.recipe_id,
      eaten_at: new Date().toISOString(),
      meal_type: body.meal_type,
      portion_size: parsePortion(body.portion_size),
      rating,
      notes,
    })
    .select("id, calories_consumed, eaten_at")
    .single();

  if (error) {
    return NextResponse.json({ error: "Хоол тэмдэглэхэд алдаа гарлаа" }, { status: 500 });
  }

  return NextResponse.json({ success: true, log: data });
}
