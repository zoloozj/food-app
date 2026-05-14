import { NextResponse, type NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/server";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

type RecipeRow = {
  id: string;
  name_mn: string;
  description_mn: string | null;
  categories: string[];
  meal_type: string;
  suitable_for: string[];
  avoid_if: string[];
  difficulty: string;
  calories: number;
};

type OpenAiEmbeddingResponse = {
  data?: Array<{ embedding?: number[] }>;
  error?: { message?: string };
};

const CATEGORY_MN: Record<string, string> = {
  mongol: "монгол уламжлалт хоол",
  vegan: "веган ургамлан хоол",
  vegetarian: "цагаан хоол мах багатай",
  italian: "итали хоол паста ризотто",
  asian: "ази хоол хятад япон тайланд",
  indian: "энэтхэг карри хоол",
  fitness: "фитнес уураг ихтэй тамирчид",
  kids: "хүүхдэд тохирох амттай",
  world: "дэлхийн хоол олон улс",
  pastry: "нарийн боов торт бялуу cookie",
  drinks: "ундаа smoothie сок",
  breakfast: "өглөөний хоол",
  lunch: "өдрийн хоол",
  dinner: "оройн хоол",
  snack: "зууш хөнгөн хоол",
};

const SUITABLE_FOR_MN: Record<string, string> = {
  general: "ерөнхий",
  vegan: "веган ургамлан",
  vegetarian: "цагаан хоол",
  fitness: "фитнес тамирчид",
  kids: "хүүхэд",
  diabetes: "чихрийн шижин",
};

function buildEmbeddingText(recipe: RecipeRow): string {
  const categories = recipe.categories.map((c) => CATEGORY_MN[c] ?? c).join(", ");
  const suitableFor = recipe.suitable_for.map((s) => SUITABLE_FOR_MN[s] ?? s).join(", ");
  const mealType = CATEGORY_MN[recipe.meal_type] ?? recipe.meal_type;

  return [
    recipe.name_mn,
    recipe.description_mn ?? "",
    `Ангилал: ${categories}`,
    `Хоолны цаг: ${mealType}`,
    `Тохирох: ${suitableFor}`,
    `Илчлэг: ${recipe.calories}ккал`,
    `Хүндрэл: ${recipe.difficulty}`,
  ]
    .filter(Boolean)
    .join(" | ");
}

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

  const openAiApiKey = process.env.OPENAI_API_KEY;
  if (!openAiApiKey) {
    return NextResponse.json({ error: "OpenAI API key тохиргоогүй" }, { status: 500 });
  }

  const body = await request.json().catch(() => ({})) as { limit?: number; regenerate?: boolean };
  const limit = Math.min(typeof body.limit === "number" ? body.limit : 50, 100);
  const regenerate = body.regenerate === true;

  const adminSupabase = createAdminClient();

  let query = adminSupabase
    .from("recipes")
    .select("id, name_mn, description_mn, categories, meal_type, suitable_for, avoid_if, difficulty, calories")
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
    const text = buildEmbeddingText(recipe);

    try {
      const embRes = await fetch("https://api.openai.com/v1/embeddings", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model: "text-embedding-3-small", input: text }),
      });
      const embData = (await embRes.json()) as OpenAiEmbeddingResponse;
      const embedding = embData.data?.[0]?.embedding;

      if (!embRes.ok || !embedding) {
        failed++;
        continue;
      }

      const { error: updateError } = await adminSupabase
        .from("recipes")
        .update({ embedding } as Record<string, unknown>)
        .eq("id", recipe.id);

      if (updateError) {
        failed++;
      } else {
        updated++;
      }
    } catch {
      failed++;
    }
  }

  return NextResponse.json({ updated, failed, total: recipes.length });
}
