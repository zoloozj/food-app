import { NextResponse, type NextRequest } from "next/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../_supabase";

export async function GET(req: NextRequest) {
  const supabase = await createApiSupabaseClient(req);
  const user = await getAuthenticatedUser(req, supabase);
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const url = new URL(req.url);
  const collection = url.searchParams.get("collection");
  const mealType = url.searchParams.get("meal_type");
  const limit = Number(url.searchParams.get("limit") ?? "20");

  let query = supabase
    .from("user_bookmarks")
    .select("*")
    .eq("user_id", user.id)
    .order("bookmarked_at", { ascending: false })
    .limit(limit);

  if (collection) query = query.eq("collection", collection);
  if (mealType) query = query.eq("meal_type", mealType);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ bookmarks: data ?? [] });
}

export async function POST(req: NextRequest) {
  const supabase = await createApiSupabaseClient(req);
  const user = await getAuthenticatedUser(req, supabase);
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const body = (await req.json()) as {
    recipe_id?: string;
    collection?: string;
    notes?: string;
  };
  const { recipe_id, collection = "default", notes } = body;

  if (!recipe_id) {
    return NextResponse.json({ error: "recipe_id шаардлагатай" }, { status: 400 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("bookmarks")
    .upsert(
      { user_id: user.id, recipe_id, collection, notes: notes ?? null },
      { onConflict: "user_id,recipe_id" },
    )
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ bookmark: data }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const supabase = await createApiSupabaseClient(req);
  const user = await getAuthenticatedUser(req, supabase);
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const url = new URL(req.url);
  const recipeId = url.searchParams.get("recipe_id");

  if (!recipeId) {
    return NextResponse.json({ error: "recipe_id шаардлагатай" }, { status: 400 });
  }

  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", user.id)
    .eq("recipe_id", recipeId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
