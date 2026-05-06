import { NextResponse, type NextRequest } from "next/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../../_supabase";

type RouteContext = { params: Promise<{ id: string }> };

type CompleteRequestBody = {
  recipe_id: string;
  scheduled_date: string;
  meal_type: "breakfast" | "lunch" | "dinner";
  rating?: number;
  notes?: string;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: mealPlanId } = await context.params;
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  let body: Partial<CompleteRequestBody>;
  try {
    body = (await request.json()) as Partial<CompleteRequestBody>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  if (!body.scheduled_date || !body.meal_type || !body.recipe_id) {
    return NextResponse.json({ error: "Хүсэлт дутуу байна" }, { status: 400 });
  }

  // Verify the plan belongs to this user
  const { data: plan } = await supabase
    .from("meal_plans")
    .select("id, meals_completed, total_meals")
    .eq("id", mealPlanId)
    .eq("user_id", authUser.id)
    .maybeSingle();

  if (!plan) {
    return NextResponse.json({ error: "Дэглэм олдсонгүй" }, { status: 404 });
  }

  // Mark the log entry as completed
  const { error: logError } = await supabase
    .from("meal_plan_logs")
    .update({
      is_completed: true,
      completed_at: new Date().toISOString(),
      ...(typeof body.rating === "number" ? { rating: body.rating } : {}),
      ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
    })
    .eq("meal_plan_id", mealPlanId)
    .eq("user_id", authUser.id)
    .eq("scheduled_date", body.scheduled_date)
    .eq("meal_type", body.meal_type)
    .eq("is_completed", false);

  if (logError) {
    return NextResponse.json({ error: "Хоол тэмдэглэхэд алдаа гарлаа" }, { status: 500 });
  }

  // Increment meals_completed counter on the plan
  const newCompleted = Math.min(plan.meals_completed + 1, plan.total_meals);
  await supabase
    .from("meal_plans")
    .update({ meals_completed: newCompleted, updated_at: new Date().toISOString() })
    .eq("id", mealPlanId);

  // Mirror to meal_logs for historical tracking
  await supabase.from("meal_logs").insert({
    user_id: authUser.id,
    recipe_id: body.recipe_id,
    eaten_at: new Date().toISOString(),
    portion_size: 1,
    meal_type: body.meal_type,
    rating: body.rating ?? null,
    notes: body.notes ?? null,
  });

  return NextResponse.json({ success: true, meals_completed: newCompleted });
}
