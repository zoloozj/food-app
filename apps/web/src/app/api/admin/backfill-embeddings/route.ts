import { NextResponse, type NextRequest } from "next/server";

import { buildRecipeEmbeddingText, generateEmbedding } from "@/lib/embedding";
import { createAdminClient } from "@/lib/supabase/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

type RecipeRow = {
  id: string;
  name_mn: string;
  description_mn: string | null;
  categories: string[];
  meal_type: string;
  suitable_for: string[];
  difficulty: string;
  calories: number;
};

function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase());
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

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OpenAI API key тохиргоогүй" }, { status: 500 });
  }

  const body = await request.json().catch(() => ({})) as { limit?: number; regenerate?: boolean };
  const limit = Math.min(typeof body.limit === "number" ? body.limit : 50, 100);
  const regenerate = body.regenerate === true;

  const adminSupabase = createAdminClient();

  let query = adminSupabase
    .from("recipes")
    .select("id, name_mn, description_mn, categories, meal_type, suitable_for, difficulty, calories")
    .eq("is_published", true)
    .limit(limit);

  if (!regenerate) {
    query = query.is("embedding", null);
  }

  const { data: recipes, error: fetchError } = await query;

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }
  if (!recipes || recipes.length === 0) {
    return NextResponse.json({ updated: 0, message: "Боловсруулах рецепт байхгүй байна" });
  }

  let updated = 0;
  let failed = 0;

  for (const recipe of recipes as RecipeRow[]) {
    const text = buildRecipeEmbeddingText(recipe);
    const embedding = await generateEmbedding(text);

    if (!embedding) {
      failed++;
      continue;
    }

    const { error: updateError } = await adminSupabase
      .from("recipes")
      .update({ embedding })
      .eq("id", recipe.id);

    if (updateError) {
      failed++;
    } else {
      updated++;
    }
  }

  return NextResponse.json({ updated, failed, total: recipes.length });
}
