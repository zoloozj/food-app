import { NextResponse, type NextRequest } from "next/server";

import { getClaudeClient } from "@/lib/claude/client";
import type { GeneratedRecipe, GenerateRecipesRequest, RecipeCategory } from "@/types/generator";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

const GENERATE_MODEL = "gpt-5.4";
const GENERATE_MAX_TOKENS = 8000;

const categoryPrompts: Record<RecipeCategory, string> = {
  mongol: "Монгол үндэсний уламжлалт хоолнууд — хуушуур, банш, цуйван, буузгэх мэт.",
  vegan: "Vegan хоолны жорууд. Зөвхөн ургамлын гаралтай орц — мах, загас, тахиа, өндөг, сүү, цагаан идээ, зөгийн бал зэрэг бүх амьтны гаралтай бүтээгдэхүүн огт орохгүй.",
  vegetarian: "Vegetarian (цагаан хоол) жорууд. Сүү, цагаан идээ, зөгийн бал зөвшөөрнө. Харин мах, загас, тахиа, өндөг огт орохгүй.",
  italian: "Итали үндэсний хоолнууд — паста, ризотто, пицца гэх мэт.",
  asian: "Зүүн өмнөд Азийн хоолнууд — Хятад, Тайланд, Япон, Солонгос.",
  indian: "Энэтхэг үндэсний хоолнууд — карри, бирьяни, тандури.",
  fitness: "Уураг ихтэй, фитнес тамирчдад зориулсан хоолнууд.",
  kids: "Хүүхдэд тохирох амттай, эрүүл хоолнууд.",
  world: "Дэлхийн улс орны алдартай хоолнууд (Монгол биш).",
};

const categoryDefaultSuitableFor: Record<RecipeCategory, string[]> = {
  mongol: ["general"],
  vegan: ["vegan", "vegetarian", "general"],
  vegetarian: ["vegetarian", "general"],
  italian: ["general"],
  asian: ["general"],
  indian: ["general"],
  fitness: ["fitness", "general"],
  kids: ["general"],
  world: ["general"],
};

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
    value === "world"
  );
}

function isMealType(value: unknown): value is GeneratedRecipe["meal_type"] {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function isDifficulty(value: unknown): value is GeneratedRecipe["difficulty"] {
  return value === "easy" || value === "medium" || value === "hard";
}

function toPositiveNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function toNonNegativeNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function normalizeIngredient(raw: unknown): { name_mn: string; amount: number; unit: string } | null {
  if (typeof raw !== "object" || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const name_mn = typeof obj.name_mn === "string" ? obj.name_mn.trim() : "";
  if (!name_mn) return null;
  return {
    name_mn,
    amount: toPositiveNumber(obj.amount, 100),
    unit: typeof obj.unit === "string" && obj.unit.trim() ? obj.unit.trim() : "г",
  };
}

function normalizeRecipe(raw: unknown, category: RecipeCategory): GeneratedRecipe | null {
  if (typeof raw !== "object" || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const name_mn = typeof obj.name_mn === "string" ? obj.name_mn.trim() : "";
  if (!name_mn) return null;

  const rawIngredients = Array.isArray(obj.ingredients) ? obj.ingredients : [];
  const ingredients = rawIngredients.map(normalizeIngredient).filter((ing): ing is NonNullable<typeof ing> => ing !== null);

  const suitable_for = toStringArray(obj.suitable_for);

  return {
    name_mn,
    name_en: typeof obj.name_en === "string" ? obj.name_en.trim() : "",
    category,
    meal_type: isMealType(obj.meal_type) ? obj.meal_type : "lunch",
    calories: toNonNegativeNumber(obj.calories, 300),
    protein_g: toNonNegativeNumber(obj.protein_g, 10),
    carbs_g: toNonNegativeNumber(obj.carbs_g, 30),
    fat_g: toNonNegativeNumber(obj.fat_g, 10),
    suitable_for: suitable_for.length > 0 ? suitable_for : categoryDefaultSuitableFor[category],
    avoid_if: toStringArray(obj.avoid_if),
    prep_minutes: toPositiveNumber(obj.prep_minutes, 30),
    difficulty: isDifficulty(obj.difficulty) ? obj.difficulty : "easy",
    description_mn: typeof obj.description_mn === "string" ? obj.description_mn.trim() : "",
    instructions_mn: typeof obj.instructions_mn === "string" ? obj.instructions_mn.trim() : "",
    ingredients,
  };
}

function extractJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) throw new Error("JSON олдсонгүй");
  return JSON.parse(text.slice(start, end + 1));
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

  let body: Partial<GenerateRecipesRequest>;

  try {
    body = (await request.json()) as Partial<GenerateRecipesRequest>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  if (!isRecipeCategory(body.category)) {
    return NextResponse.json({ error: "Категори буруу байна" }, { status: 400 });
  }

  const count = typeof body.count === "number" && body.count >= 5 && body.count <= 20 ? body.count : 10;
  const category = body.category;
  const mealTypesFilter =
    Array.isArray(body.meal_types) && body.meal_types.length > 0
      ? `\nЗөвхөн дараах хоолны төрлүүдийг үүсгэ: ${body.meal_types.join(", ")}.`
      : "";

  const userMessage = String.raw`${categoryPrompts[category]} ${count} ширхэг жорыг олж дараах JSON форматаар буцаа:${mealTypesFilter}

{
  "recipes": [
    {
      "name_mn": "Жорын Монгол нэр",
      "name_en": "English name",
      "meal_type": "breakfast|lunch|dinner|snack",
      "calories": 350,
      "protein_g": 20.5,
      "carbs_g": 40.0,
      "fat_g": 12.0,
      "suitable_for": ["general", "vegan", "weight_loss"],
      "avoid_if": ["diabetes"],
      "prep_minutes": 30,
      "difficulty": "easy|medium|hard",
      "description_mn": "Богино тайлбар (1-2 өгүүлбэр)",
      "instructions_mn": "1. Алхам нэг.\n2. Алхам хоёр.\n3. ...",
      "ingredients": [
        { "name_mn": "Орцын нэр", "amount": 200, "unit": "г" }
      ]
    }
  ]
}

Зөвхөн JSON буцаа, өөр текст бичихгүй.`;

  try {
    const openai = getClaudeClient();

    const response = await openai.chat.completions.create({
      model: GENERATE_MODEL,
      max_completion_tokens: GENERATE_MAX_TOKENS,
      messages: [
        {
          role: "system",
          content: "Чи Монгол хэлтэй хоолны мэргэжилтэн. Бодит жорыг мэдлэгтээ тулгуурлан үүсгэ. Орц, алхамыг Монгол хэлнээ нарийн орчуулна. Калори болон макро тэжээллэг чанарыг бодитоор тооцно.",
        },
        { role: "user", content: userMessage },
      ],
    });

    const textContent = response.choices[0]?.message?.content ?? "";

    if (!textContent) {
      return NextResponse.json({ error: "AI хариу өгсөнгүй" }, { status: 502 });
    }

    let parsed: unknown;
    try {
      parsed = extractJsonObject(textContent);
    } catch {
      return NextResponse.json({ error: "JSON задлахад алдаа гарлаа" }, { status: 502 });
    }

    if (typeof parsed !== "object" || parsed === null || !("recipes" in parsed) || !Array.isArray((parsed as { recipes: unknown }).recipes)) {
      return NextResponse.json({ error: "Хариуны формат буруу байна" }, { status: 502 });
    }

    const rawRecipes = (parsed as { recipes: unknown[] }).recipes;
    const recipes = rawRecipes.map((r) => normalizeRecipe(r, category)).filter((r): r is GeneratedRecipe => r !== null);

    return NextResponse.json({
      recipes,
      generated_at: new Date().toISOString(),
      category,
      count: recipes.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "AI жор үүсгэхэд алдаа гарлаа", detail: message }, { status: 500 });
  }
}
