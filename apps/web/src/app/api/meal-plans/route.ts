import { NextResponse, type NextRequest } from "next/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../_supabase";

export async function GET(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("meal_plans")
    .select("id, name_mn, days, goal, is_active, starts_at, expires_at, generated_at, meals_completed, total_meals, created_at")
    .eq("user_id", authUser.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: "Дэглэм татахад алдаа гарлаа" }, { status: 500 });
  }

  const plans = data ?? [];
  const activePlan = plans.find((p) => p.is_active) ?? null;
  const history = plans.filter((p) => !p.is_active);

  return NextResponse.json({ active_plan: activePlan, history });
}
