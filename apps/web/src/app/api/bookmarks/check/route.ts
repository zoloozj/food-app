import { NextResponse, type NextRequest } from "next/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

export async function GET(req: NextRequest) {
  const supabase = await createApiSupabaseClient(req);
  const user = await getAuthenticatedUser(req, supabase);
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const url = new URL(req.url);
  const raw = url.searchParams.get("recipe_ids") ?? "";
  const recipeIds = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (recipeIds.length === 0) {
    return NextResponse.json({ bookmarked_ids: [] });
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .select("recipe_id")
    .eq("user_id", user.id)
    .in("recipe_id", recipeIds);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const bookmarked_ids = (data ?? []).map(
    (row) => (row as { recipe_id: string }).recipe_id,
  );

  return NextResponse.json({ bookmarked_ids });
}
