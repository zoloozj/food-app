import { NextResponse, type NextRequest } from "next/server";

import { OPENAI_MODEL, getOpenAIClient } from "@/lib/claude/client";
import type { Difficulty, MealType, Recipe } from "@/types/database";

import { checkRateLimit, logAiRequest, rateLimitErrorResponse } from "@/lib/utils/rate-limit";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

type SearchRequestBody = {
  query?: string;
  meal_type?: string;
  difficulty?: string;
  suitable_for?: string;
  limit?: number;
  categories?: string[];
};

type OpenAiEmbeddingResponse = {
  data?: Array<{ embedding?: number[] }>;
  error?: { message?: string };
};

type RpcSearchResult = {
  id: string;
  name_mn: string;
  meal_type: MealType;
  calories: number;
  suitable_for: string[];
  similarity: number;
};

type SearchRecipesRpc = (
  fn: "search_recipes_by_embedding",
  args: { query_embedding: number[]; match_count: number; filter_meal_type: string | null },
) => Promise<{ data: RpcSearchResult[] | null; error: { message: string } | null }>;

type SearchResultRecipe = Pick<
  Recipe,
  | "id"
  | "name_mn"
  | "meal_type"
  | "calories"
  | "suitable_for"
  | "prep_minutes"
  | "difficulty"
  | "image_url"
  | "description_mn"
> & {
  similarity: number;
  reason?: string;
};

function isMealType(value: unknown): value is MealType {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function isDifficulty(value: unknown): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

function normalizeLimit(value: unknown, max: number): number {
  const n = typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 5;
  return Math.min(n, max);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return "Тодорхойгүй алдаа";
}

// Монгол хайлтын үгийг Англи нэр томьёогоор баяжуулах
const MN_TO_EN_KEYWORDS: [RegExp, string][] = [
  [/уураг|протейн/i, "protein high-protein"],
  [/фитнес|тамир|биеийн тамир/i, "fitness gym workout"],
  [/веган|ургамлан/i, "vegan plant-based"],
  [/цагаан хоол|vegetarian/i, "vegetarian"],
  [/монгол|уламжлалт/i, "mongolian traditional"],
  [/хүүхэд|хүүхдэд/i, "kids children"],
  [/илчлэг бага|diet|дієта/i, "low calorie diet"],
  [/өглөөний/i, "breakfast morning"],
  [/өдрийн/i, "lunch midday"],
  [/оройн/i, "dinner evening"],
  [/зууш|хөнгөн/i, "snack light"],
  [/итали/i, "italian pasta"],
  [/ази|хятад|япон|тайланд/i, "asian chinese japanese thai"],
  [/энэтхэг|карри/i, "indian curry"],
  [/дэлхий/i, "world international"],
  [/боов|торт|бялуу/i, "pastry cake dessert"],
  [/ундаа|smoothie/i, "drink smoothie juice"],
  [/зун|хөнгөн|салат/i, "summer light salad fresh"],
  [/хурдан|хялбар/i, "quick easy fast"],
  [/тэжээллэг|эрүүл/i, "healthy nutritious"],
];

function enhanceQuery(query: string): string {
  const extras: string[] = [];
  for (const [pattern, keywords] of MN_TO_EN_KEYWORDS) {
    if (pattern.test(query)) {
      extras.push(keywords);
    }
  }
  return extras.length > 0 ? `${query} ${extras.join(" ")}` : query;
}

async function buildReasons(
  query: string,
  recipes: SearchResultRecipe[],
): Promise<Map<string, string>> {
  const top = recipes.slice(0, 3);
  if (top.length === 0) return new Map();

  const reasonMap = new Map<string, string>();
  try {
    const openai = getOpenAIClient();
    const list = top.map((r, i) => `${i + 1}. ${r.name_mn} (${r.calories}ккал)`).join("\n");
    const response = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      max_completion_tokens: 300,
      messages: [
        {
          role: "system",
          content:
            'Та хоолны зөвлөх. Хүсэлтэд яагаад энэ жор тохирохыг Монгол хэлээр нэг богино өгүүлбэрээр тайлбарла. JSON массив хэлбэрээр хариул: [{"id":"...","reason":"..."}]',
        },
        {
          role: "user",
          content: `Хайлт: "${query}"\n\nЖорууд:\n${list}\n\nID-ууд: ${top.map((r) => r.id).join(", ")}`,
        },
      ],
    });

    const text = response.choices[0]?.message?.content ?? "";
    const start = text.indexOf("[");
    const end = text.lastIndexOf("]");
    if (start !== -1 && end > start) {
      const parsed = JSON.parse(text.slice(start, end + 1)) as Array<{
        id?: string;
        reason?: string;
      }>;
      for (const item of parsed) {
        if (typeof item.id === "string" && typeof item.reason === "string") {
          reasonMap.set(item.id, item.reason);
        }
      }
    }
  } catch {
    // reason generation is non-fatal
  }
  return reasonMap;
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const user = await getAuthenticatedUser(request, supabase);

  if (!user) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const limit = await checkRateLimit(user.id, "/api/ai/search");
  if (!limit.allowed) {
    return rateLimitErrorResponse(limit);
  }

  let body: SearchRequestBody;
  try {
    body = (await request.json()) as SearchRequestBody;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const query = body.query?.trim();
  if (!query) {
    return NextResponse.json({ error: "Хайлтын үг оруулна уу" }, { status: 400 });
  }

  const isPro = limit.isPro;
  const maxResults = isPro ? 10 : 5;
  const requestedLimit = normalizeLimit(body.limit, maxResults);
  const categoryFilter = Array.isArray(body.categories) && body.categories.length > 0
    ? body.categories.filter((c): c is string => typeof c === "string")
    : null;
  const suitableForFilter = typeof body.suitable_for === "string" && body.suitable_for.trim()
    ? body.suitable_for.trim()
    : null;

  // ── Generate query embedding ───────────────────────────────────────────────
  const openAiApiKey = process.env.OPENAI_API_KEY;
  if (!openAiApiKey) {
    return NextResponse.json({ error: "OpenAI тохиргоо дутуу байна" }, { status: 500 });
  }

  // Монгол хайлтыг Англи нэр томьёогоор баяжуулж embedding-ийн чанар сайжруулна
  const enhancedQuery = enhanceQuery(query);

  let queryEmbedding: number[] | undefined;
  try {
    const embeddingRes = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: "text-embedding-3-small", input: enhancedQuery }),
    });
    const embeddingData = (await embeddingRes.json()) as OpenAiEmbeddingResponse;
    queryEmbedding = embeddingData.data?.[0]?.embedding;
    if (!embeddingRes.ok || !queryEmbedding) {
      return NextResponse.json({ error: "Embedding үүсгэхэд алдаа гарлаа" }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Embedding үүсгэхэд алдаа гарлаа" }, { status: 502 });
  }

  // ── Vector search ──────────────────────────────────────────────────────────
  // Category filter байвал post-filter-т зориулж илүү их татна
  const rpcMatchCount = categoryFilter ? Math.min(requestedLimit * 8, 60) : requestedLimit;

  let rpcResults: RpcSearchResult[] | null;
  try {
    const rpc = supabase.rpc.bind(supabase) as unknown as SearchRecipesRpc;
    const result = await rpc("search_recipes_by_embedding", {
      query_embedding: queryEmbedding,
      match_count: rpcMatchCount,
      filter_meal_type: isMealType(body.meal_type) ? body.meal_type : null,
    });
    if (result.error) throw new Error(result.error.message);
    rpcResults = result.data;
  } catch (error) {
    const details = getErrorMessage(error);
    console.error("Semantic search RPC failed", { details });
    return NextResponse.json(
      {
        error: "Semantic хайлт хийхэд алдаа гарлаа",
        ...(process.env.NODE_ENV !== "production" ? { details } : {}),
      },
      { status: 500 },
    );
  }

  // ── Text-based fallback when no embeddings exist yet ─────────────────────
  if (!rpcResults || rpcResults.length === 0) {
    const textQuery = query.slice(0, 100);
    // Enriched keywords-аас хайлтын үгс авна
    const keywordTokens = enhancedQuery
      .split(/\s+/)
      .filter((t) => t.length >= 3)
      .slice(0, 6);

    // Монгол болон Англи keyword бүрийг OR-оор хайна
    const orParts = [
      `name_mn.ilike.%${textQuery}%`,
      `description_mn.ilike.%${textQuery}%`,
      ...keywordTokens.map((t) => `name_mn.ilike.%${t}%`),
      ...keywordTokens.map((t) => `description_mn.ilike.%${t}%`),
    ].join(",");

    let textQ = supabase
      .from("recipes")
      .select("id, name_mn, meal_type, calories, suitable_for, prep_minutes, difficulty, image_url, description_mn")
      .eq("is_published", true)
      .or(orParts);
    if (isMealType(body.meal_type)) textQ = textQ.eq("meal_type", body.meal_type);
    if (categoryFilter) textQ = textQ.contains("categories", categoryFilter.slice(0, 1));
    if (suitableForFilter) textQ = textQ.contains("suitable_for", [suitableForFilter]);

    const { data: textResults } = await textQ.order("view_count", { ascending: false }).limit(requestedLimit * 3);

    // Keyword давхцлаар score тооцно
    const scored = (textResults ?? []).map((r) => {
      const haystack = `${r.name_mn} ${r.description_mn ?? ""}`.toLowerCase();
      const score = keywordTokens.reduce((acc, t) => acc + (haystack.includes(t.toLowerCase()) ? 1 : 0), 0);
      return { ...r, _score: score };
    });
    scored.sort((a, b) => b._score - a._score);

    await logAiRequest(user.id, "/api/ai/search");
    return NextResponse.json({
      recipes: scored.slice(0, requestedLimit).map(({ _score: _, ...r }) => ({
        ...r,
        similarity: 0,
      })),
      query,
      is_limited: !isPro,
    });
  }

  // ── Fetch full recipe fields for the matched IDs ───────────────────────────
  const ids = rpcResults.map((r) => r.id);
  const { data: fullRecipes } = await supabase
    .from("recipes")
    .select("id, name_mn, meal_type, calories, suitable_for, categories, prep_minutes, difficulty, image_url, description_mn")
    .in("id", ids);

  type PartialRecipe = Pick<
    Recipe,
    "id" | "name_mn" | "meal_type" | "calories" | "suitable_for" | "categories" | "prep_minutes" | "difficulty" | "image_url" | "description_mn"
  >;
  const recipeMap = new Map<string, PartialRecipe>();
  for (const r of (fullRecipes ?? []) as PartialRecipe[]) {
    recipeMap.set(r.id, r);
  }

  // Preserve ranking order from RPC
  let allResults: SearchResultRecipe[] = rpcResults
    .map((rpcRow) => {
      const full = recipeMap.get(rpcRow.id);
      return {
        id: rpcRow.id,
        name_mn: rpcRow.name_mn,
        meal_type: rpcRow.meal_type,
        calories: rpcRow.calories,
        suitable_for: full?.suitable_for ?? rpcRow.suitable_for,
        prep_minutes: full?.prep_minutes ?? 0,
        difficulty: (full?.difficulty ?? "easy") as Difficulty,
        image_url: full?.image_url ?? null,
        description_mn: full?.description_mn ?? null,
        similarity: rpcRow.similarity,
      };
    })
    .filter((recipe) => (isDifficulty(body.difficulty) ? recipe.difficulty === body.difficulty : true));

  // ── Category post-filter ───────────────────────────────────────────────────
  if (categoryFilter) {
    const categorySet = new Set(categoryFilter);
    const filtered = allResults.filter((rpcRow) => {
      const full = recipeMap.get(rpcRow.id);
      const recipeCategories = full?.categories ?? [];
      return recipeCategories.some((c) => categorySet.has(c));
    });
    // Хэрэв filter хийсний дараа хэтэрхий цөөн үр дүн байвал filter-г зөөлрүүлэхгүй —
    // category-д нийцэхгүй жор буцаахаас цөөн ч гэсэн зөв үр дүн дээр байхыг эрхэмлэнэ
    allResults = filtered.slice(0, requestedLimit);
  }

  // ── Dietary post-filter (explicit request only) ───────────────────────────
  let results = allResults;
  if (suitableForFilter) {
    const filtered = suitableForFilter === "vegan"
      ? allResults.filter((r) => r.suitable_for.includes("vegan"))
      : allResults.filter((r) => r.suitable_for.includes(suitableForFilter));
    if (filtered.length > 0) results = filtered;
  }

  // ── Add Claude reasons for top 3 ──────────────────────────────────────────
  const reasonMap = await buildReasons(query, results);
  for (const recipe of results) {
    const reason = reasonMap.get(recipe.id);
    if (reason) recipe.reason = reason;
  }

  await logAiRequest(user.id, "/api/ai/search");
  return NextResponse.json({
    recipes: results,
    query,
    is_limited: !isPro,
  });
}
