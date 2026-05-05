import { NextResponse, type NextRequest } from "next/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("meal_plans")
    .select("*")
    .eq("id", id)
    .eq("user_id", authUser.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Дэглэм татахад алдаа гарлаа" }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Дэглэм олдсонгүй" }, { status: 404 });
  }

  return NextResponse.json({ meal_plan: data });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const { error } = await supabase
    .from("meal_plans")
    .delete()
    .eq("id", id)
    .eq("user_id", authUser.id);

  if (error) {
    return NextResponse.json({ error: "Дэглэм устгахад алдаа гарлаа" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
