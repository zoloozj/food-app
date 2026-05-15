import { NextResponse, type NextRequest } from "next/server";

import { OPENAI_MODEL, getOpenAIClient } from "@/lib/claude/client";
import type { Difficulty, MealType, Recipe, RecipeCategory } from "@/types/database";

import { checkRateLimit, logAiRequest, rateLimitErrorResponse } from "@/lib/utils/rate-limit";
import { transliterateQuery } from "@/lib/utils/transliterate";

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

type TrigramRpcResult = {
  id: string;
  trgm_similarity: number;
};

type SearchRecipesByTrigramRpc = (
  fn: "search_recipes_by_trigram",
  args: { query_text: string; similarity_threshold: number; result_limit: number },
) => Promise<{ data: TrigramRpcResult[] | null; error: { message: string } | null }>;

type CandidateRecipe = Pick<
  Recipe,
  | "id"
  | "name_mn"
  | "name_en"
  | "category"
  | "categories"
  | "meal_type"
  | "calories"
  | "protein_g"
  | "carbs_g"
  | "fat_g"
  | "suitable_for"
  | "avoid_if"
  | "prep_minutes"
  | "difficulty"
  | "image_url"
  | "description_mn"
  | "view_count"
>;

type CandidateWithSimilarity = CandidateRecipe & {
  semanticSimilarity?: number;
  trigramSimilarity?: number;
};

type SearchUserProfile = {
  goal: string | null;
  conditions: string[] | null;
  allergies: string[] | null;
  food_style: string | null;
  activity_level: string | null;
};

type ProfileClient = {
  from(table: "user_profiles"): {
    select(columns: string): {
      eq(column: "id", value: string): {
        maybeSingle(): Promise<{ data: SearchUserProfile | null; error: { message: string } | null }>;
      };
    };
  };
};

type SearchResultRecipe = Pick<
  Recipe,
  | "id"
  | "name_mn"
  | "category"
  | "categories"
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

type ScoreBreakdown = {
  text: number;
  category: number;
  profile: number;
  semantic: number;
  trigram: number;
  popularity: number;
};

type RankedRecipe = SearchResultRecipe & {
  _score: number;
  _scores: ScoreBreakdown;
};

const RECIPE_SEARCH_SELECT =
  "id, name_mn, name_en, category, categories, meal_type, calories, protein_g, carbs_g, fat_g, suitable_for, avoid_if, prep_minutes, difficulty, image_url, description_mn, view_count";

const RECIPE_CATEGORY_VALUES = new Set<string>([
  "mongol",
  "vegan",
  "vegetarian",
  "italian",
  "asian",
  "indian",
  "fitness",
  "kids",
  "world",
  "pastry",
  "drinks",
]);

const CATEGORY_VALUES = new Set<string>([
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  ...RECIPE_CATEGORY_VALUES,
]);

const CATEGORY_KEYWORDS: Record<string, string> = {
  mongol: "монгол уламжлалт хоол mongolian traditional",
  vegan: "веган ургамлан хоол vegan plant-based",
  vegetarian: "цагаан хоол махгүй vegetarian",
  italian: "итали хоол паста ризотто italian pasta",
  asian: "ази хоол хятад япон тайланд asian chinese japanese thai",
  indian: "энэтхэг карри хоол indian curry",
  fitness: "фитнес уураг ихтэй protein high-protein gym workout",
  kids: "хүүхдэд тохирох хүүхдийн хоол kids children",
  world: "дэлхийн хоол олон улс world international",
  pastry: "нарийн боов торт бялуу cake pastry dessert",
  drinks: "ундаа smoothie сок juice drinks",
  breakfast: "өглөөний хоол breakfast morning",
  lunch: "өдрийн хоол lunch midday",
  dinner: "оройн хоол dinner evening",
  snack: "зууш хөнгөн хоол snack light",
};

const SUITABLE_KEYWORDS: Record<string, string> = {
  general: "ерөнхий general",
  vegan: "веган vegan",
  vegetarian: "цагаан хоол vegetarian",
  fitness: "фитнес fitness protein",
  kids: "хүүхэд kids children",
  diabetes: "чихрийн шижин diabetes",
};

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

function isMealType(value: unknown): value is MealType {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function isDifficulty(value: unknown): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

function isRecipeCategory(value: string): value is RecipeCategory {
  return RECIPE_CATEGORY_VALUES.has(value);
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

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .toLocaleLowerCase("mn-MN")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const token of normalizeText(value).split(" ")) {
    if (token.length < 2 || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
  }
  return tokens;
}

function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values));
}

function enhanceQuery(query: string): string {
  const extras: string[] = [];
  for (const [pattern, keywords] of MN_TO_EN_KEYWORDS) {
    if (pattern.test(query)) {
      extras.push(keywords);
    }
  }
  return extras.length > 0 ? `${query} ${extras.join(" ")}` : query;
}

function parseCategoryFilter(values: unknown): string[] {
  if (!Array.isArray(values)) return [];

  return uniqueStrings(
    values
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim().toLowerCase())
      .filter((value) => CATEGORY_VALUES.has(value)),
  ).slice(0, 5);
}

function splitCsv(value: string | null | undefined): string[] {
  return uniqueStrings(
    (value ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

function scoreText(recipe: CandidateRecipe, query: string, rawTokens: string[], enhancedTokens: string[]): number {
  const normalizedQuery = normalizeText(query);
  const name = normalizeText(recipe.name_mn);
  const nameEn = normalizeText(recipe.name_en);
  const description = normalizeText(recipe.description_mn);
  const categoryText = normalizeText(
    [recipe.category, ...recipe.categories, recipe.meal_type, ...recipe.suitable_for]
      .map((value) => CATEGORY_KEYWORDS[value] ?? SUITABLE_KEYWORDS[value] ?? value)
      .join(" "),
  );
  const haystack = `${name} ${nameEn} ${description} ${categoryText}`;
  let score = 0;

  if (normalizedQuery.length >= 2) {
    if (name.includes(normalizedQuery)) score += 360;
    if (nameEn.includes(normalizedQuery)) score += 260;
    if (description.includes(normalizedQuery)) score += 180;
  }

  for (const token of rawTokens) {
    if (name.includes(token)) score += 90;
    if (nameEn.includes(token)) score += 75;
    if (description.includes(token)) score += 45;
    if (categoryText.includes(token)) score += 35;
  }

  const rawSet = new Set(rawTokens);
  for (const token of enhancedTokens) {
    if (rawSet.has(token)) continue;
    if (haystack.includes(token)) score += 22;
  }

  return score;
}

function recipeMatchesCategory(recipe: Pick<CandidateRecipe, "meal_type" | "category" | "categories" | "suitable_for">, category: string): boolean {
  if (isMealType(category)) {
    return recipe.meal_type === category;
  }

  return (
    recipe.category === category ||
    recipe.categories.includes(category as RecipeCategory) ||
    recipe.suitable_for.includes(category)
  );
}

function scoreCategory(recipe: CandidateRecipe, categoryFilter: string[]): number {
  if (categoryFilter.length === 0) return 0;

  const matches = categoryFilter.filter((category) => recipeMatchesCategory(recipe, category)).length;
  if (matches === 0) return -35;

  const allMatchBonus = matches === categoryFilter.length ? 45 : 0;
  return matches * 85 + allMatchBonus;
}

function scoreExplicitSuitableFor(recipe: CandidateRecipe, suitableForFilter: string | null): number {
  if (!suitableForFilter) return 0;
  if (suitableForFilter === "vegan") {
    return recipe.suitable_for.includes("vegan") || recipe.categories.includes("vegan") ? 120 : -60;
  }
  return recipe.suitable_for.includes(suitableForFilter) || recipe.categories.includes(suitableForFilter as RecipeCategory) ? 100 : -40;
}

function scoreProfile(recipe: CandidateRecipe, profile: SearchUserProfile | null): number {
  if (!profile) return 0;

  let score = 0;
  const profileConditions = [...(profile.conditions ?? []), ...(profile.allergies ?? [])].map((item) => item.toLowerCase());
  const avoidIf = new Set(recipe.avoid_if.map((item) => item.toLowerCase()));
  for (const condition of profileConditions) {
    if (avoidIf.has(condition)) score -= 45;
  }

  const styles = splitCsv(profile.food_style).filter((style) => style !== "mixed" && style !== "any");
  if (styles.includes("vegan")) {
    score += recipeMatchesCategory(recipe, "vegan") ? 28 : -45;
  } else if (styles.includes("vegetarian")) {
    score += recipeMatchesCategory(recipe, "vegetarian") || recipeMatchesCategory(recipe, "vegan") ? 22 : -30;
  }

  for (const style of styles) {
    if (style === "vegan" || style === "vegetarian") continue;
    if (CATEGORY_VALUES.has(style) && recipeMatchesCategory(recipe, style)) score += 14;
  }

  if (profile.goal === "fitness") {
    if (recipeMatchesCategory(recipe, "fitness") || recipe.protein_g >= 25) score += 16;
  } else if (profile.goal === "lose_weight") {
    if (recipe.calories <= 550) score += 10;
    if (recipe.calories >= 850) score -= 10;
  } else if (profile.goal === "gain_weight") {
    if (recipe.calories >= 500) score += 8;
  }

  return clamp(score, -70, 55);
}

function scorePopularity(recipe: CandidateRecipe): number {
  return Math.min(Math.log1p(recipe.view_count) * 3, 24);
}

function displaySimilarity(scores: ScoreBreakdown): number {
  // Weights sum to 1.0: text 50%, semantic 20%, category 14%, trigram 12%, profile 2%, popularity 2%
  const text = Math.min(scores.text / 520, 1) * 0.50;
  const semantic = Math.max(scores.semantic, 0) * 0.20;
  const category = Math.min(Math.max(scores.category, 0) / 215, 1) * 0.14;
  const trigram = Math.min(scores.trigram / 200, 1) * 0.12;
  const profile = Math.min(Math.max(scores.profile, 0) / 55, 1) * 0.02;
  const popularity = Math.min(scores.popularity / 24, 1) * 0.02;
  return clamp(text + semantic + category + trigram + profile + popularity, 0.05, 0.99);
}

function addCandidates(
  candidates: Map<string, CandidateWithSimilarity>,
  rows: CandidateRecipe[] | null | undefined,
  semanticById?: Map<string, number>,
  trigramById?: Map<string, number>,
): void {
  for (const row of rows ?? []) {
    const current = candidates.get(row.id);
    const semanticSimilarity = semanticById?.get(row.id);
    const trigramSimilarity = trigramById?.get(row.id);

    candidates.set(row.id, {
      ...(current ?? row),
      ...row,
      semanticSimilarity: Math.max(current?.semanticSimilarity ?? 0, semanticSimilarity ?? 0),
      trigramSimilarity: Math.max(current?.trigramSimilarity ?? 0, trigramSimilarity ?? 0),
    });
  }
}

function addTrigramOnlyCandidates(
  candidates: Map<string, CandidateWithSimilarity>,
  fullRows: CandidateRecipe[] | null | undefined,
  trigramById: Map<string, number>,
): void {
  for (const row of fullRows ?? []) {
    const trgSim = trigramById.get(row.id) ?? 0;
    const current = candidates.get(row.id);
    candidates.set(row.id, {
      ...(current ?? row),
      ...row,
      semanticSimilarity: current?.semanticSimilarity ?? 0,
      trigramSimilarity: Math.max(current?.trigramSimilarity ?? 0, trgSim),
    });
  }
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

// In-memory guest rate limiter (per IP, resets daily)
const guestRateLimitStore = new Map<string, { count: number; date: string }>();
const GUEST_DAILY_LIMIT = 10;

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

function checkGuestRateLimit(ip: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  const entry = guestRateLimitStore.get(ip);
  if (!entry || entry.date !== today) {
    guestRateLimitStore.set(ip, { count: 1, date: today });
    return true;
  }
  if (entry.count >= GUEST_DAILY_LIMIT) return false;
  entry.count++;
  return true;
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const user = await getAuthenticatedUser(request, supabase);

  let isPro = false;

  if (user) {
    const limit = await checkRateLimit(user.id, "/api/ai/search");
    if (!limit.allowed) {
      return rateLimitErrorResponse(limit);
    }
    isPro = limit.isPro;
  } else {
    const ip = getClientIp(request);
    if (!checkGuestRateLimit(ip)) {
      return NextResponse.json(
        { error: "Өдрийн хайлтын хязгаарт хүрлээ. Нэвтэрснээр илүү их хайх боломжтой." },
        { status: 429 },
      );
    }
  }

  let body: SearchRequestBody;
  try {
    body = (await request.json()) as SearchRequestBody;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const rawQuery = body.query?.trim();
  if (!rawQuery) {
    return NextResponse.json({ error: "Хайлтын үг оруулна уу" }, { status: 400 });
  }

  // Latin → Cyrillic: "buuz" → "бууз", "khuushuur" → "хуушуур"
  const transliterated = transliterateQuery(rawQuery);
  const query = transliterated ?? rawQuery;
  const didTransliterate = transliterated !== null;

  const maxResults = isPro ? 10 : 5;
  const requestedLimit = normalizeLimit(body.limit, maxResults);
  const candidateLimit = Math.min(Math.max(requestedLimit * 12, 60), 120);
  const categoryFilter = parseCategoryFilter(body.categories);
  const suitableForFilter = typeof body.suitable_for === "string" && body.suitable_for.trim()
    ? body.suitable_for.trim().toLowerCase()
    : null;
  const mealTypeFilter = isMealType(body.meal_type) ? body.meal_type : null;

  const enhancedQuery = enhanceQuery(query);
  const rawTokens = tokenize(query).slice(0, 12);
  const enhancedTokens = tokenize(enhancedQuery).slice(0, 18);
  const lookupTokens = enhancedTokens.slice(0, 10);
  const candidates = new Map<string, CandidateWithSimilarity>();
  const profileClient = supabase as unknown as ProfileClient;

  const [{ data: profileData }, embeddingResult] = await Promise.all([
    user
      ? profileClient
          .from("user_profiles")
          .select("goal, conditions, allergies, food_style, activity_level")
          .eq("id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    (async () => {
      const openAiApiKey = process.env.OPENAI_API_KEY;
      if (!openAiApiKey) return null;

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
        if (!embeddingRes.ok || !embeddingData.data?.[0]?.embedding) {
          console.warn("Search embedding skipped", { details: embeddingData.error?.message });
          return null;
        }
        return embeddingData.data[0].embedding;
      } catch (error) {
        console.warn("Search embedding skipped", { details: getErrorMessage(error) });
        return null;
      }
    })(),
  ]);
  const profile = profileData ?? null;

  if (embeddingResult) {
    try {
      const rpc = supabase.rpc.bind(supabase) as unknown as SearchRecipesRpc;
      const result = await rpc("search_recipes_by_embedding", {
        query_embedding: embeddingResult,
        match_count: candidateLimit,
        filter_meal_type: mealTypeFilter,
      });
      if (result.error) throw new Error(result.error.message);

      const semanticById = new Map((result.data ?? []).map((row) => [row.id, row.similarity]));
      const ids = (result.data ?? []).map((row) => row.id);
      if (ids.length > 0) {
        const { data: fullRecipes, error } = await supabase
          .from("recipes")
          .select(RECIPE_SEARCH_SELECT)
          .in("id", ids);
        if (error) throw new Error(error.message);
        addCandidates(candidates, fullRecipes as CandidateRecipe[] | null, semanticById);
      }
    } catch (error) {
      console.error("Semantic search RPC failed", { details: getErrorMessage(error) });
    }
  }

  if (lookupTokens.length > 0) {
    const orParts = lookupTokens.flatMap((token) => [
      `name_mn.ilike.%${token}%`,
      `name_en.ilike.%${token}%`,
      `description_mn.ilike.%${token}%`,
    ]);

    const textQuery = supabase
      .from("recipes")
      .select(RECIPE_SEARCH_SELECT)
      .eq("is_published", true)
      .or(orParts.join(","))
      .order("view_count", { ascending: false })
      .limit(candidateLimit);

    const { data: textResults, error } = mealTypeFilter
      ? await textQuery.eq("meal_type", mealTypeFilter)
      : await textQuery;

    if (!error) {
      addCandidates(candidates, textResults as CandidateRecipe[] | null);
    } else {
      console.warn("Text search candidate fetch failed", { details: error.message });
    }
  }

  // Source 5: Trigram fuzzy search — catches typos and partial Cyrillic matches
  if (query.length >= 2) {
    try {
      const trigramRpc = supabase.rpc.bind(supabase) as unknown as SearchRecipesByTrigramRpc;
      const trigramResult = await trigramRpc("search_recipes_by_trigram", {
        query_text: query,
        similarity_threshold: 0.25,
        result_limit: candidateLimit,
      });
      if (trigramResult.error) throw new Error(trigramResult.error.message);

      const trigramRows = trigramResult.data ?? [];
      if (trigramRows.length > 0) {
        const trigramById = new Map(trigramRows.map((r) => [r.id, r.trgm_similarity]));
        const trigramIds = trigramRows.map((r) => r.id);
        const { data: trigramFull, error: trigramFetchError } = await supabase
          .from("recipes")
          .select(RECIPE_SEARCH_SELECT)
          .in("id", trigramIds);
        if (trigramFetchError) throw new Error(trigramFetchError.message);
        addTrigramOnlyCandidates(candidates, trigramFull as CandidateRecipe[] | null, trigramById);
      }
    } catch (error) {
      console.warn("Trigram search failed", { details: getErrorMessage(error) });
    }
  }

  const mealCategoryFilters = categoryFilter.filter(isMealType);
  const recipeCategoryFilters = categoryFilter.filter(isRecipeCategory);

  if (mealCategoryFilters.length > 0) {
    const { data } = await supabase
      .from("recipes")
      .select(RECIPE_SEARCH_SELECT)
      .eq("is_published", true)
      .in("meal_type", mealCategoryFilters)
      .order("view_count", { ascending: false })
      .limit(candidateLimit);
    addCandidates(candidates, data as CandidateRecipe[] | null);
  }

  if (recipeCategoryFilters.length > 0) {
    const { data } = await supabase
      .from("recipes")
      .select(RECIPE_SEARCH_SELECT)
      .eq("is_published", true)
      .overlaps("categories", recipeCategoryFilters)
      .order("view_count", { ascending: false })
      .limit(candidateLimit);
    addCandidates(candidates, data as CandidateRecipe[] | null);
  }

  if (candidates.size === 0) {
    let fallbackQuery = supabase
      .from("recipes")
      .select(RECIPE_SEARCH_SELECT)
      .eq("is_published", true)
      .order("view_count", { ascending: false })
      .limit(candidateLimit);
    if (mealTypeFilter) fallbackQuery = fallbackQuery.eq("meal_type", mealTypeFilter);
    const { data } = await fallbackQuery;
    addCandidates(candidates, data as CandidateRecipe[] | null);
  }

  let candidateRows = Array.from(candidates.values());
  if (isDifficulty(body.difficulty)) {
    candidateRows = candidateRows.filter((recipe) => recipe.difficulty === body.difficulty);
  }

  const ranked: RankedRecipe[] = candidateRows
    .map((recipe) => {
      const trigramSim = clamp(recipe.trigramSimilarity ?? 0, 0, 1);
      const scores: ScoreBreakdown = {
        text: scoreText(recipe, query, rawTokens, enhancedTokens),
        category: scoreCategory(recipe, categoryFilter) + scoreExplicitSuitableFor(recipe, suitableForFilter),
        profile: scoreProfile(recipe, profile),
        semantic: clamp(recipe.semanticSimilarity ?? 0, 0, 1),
        trigram: trigramSim * 200,
        popularity: scorePopularity(recipe),
      };
      const totalScore =
        scores.text +
        scores.category +
        scores.profile +
        scores.semantic * 95 +
        scores.trigram +
        scores.popularity;

      return {
        id: recipe.id,
        name_mn: recipe.name_mn,
        category: recipe.category,
        categories: recipe.categories,
        meal_type: recipe.meal_type,
        calories: recipe.calories,
        suitable_for: recipe.suitable_for,
        prep_minutes: recipe.prep_minutes,
        difficulty: recipe.difficulty,
        image_url: recipe.image_url,
        description_mn: recipe.description_mn,
        similarity: displaySimilarity(scores),
        _score: totalScore,
        _scores: scores,
      };
    })
    .sort((a, b) => {
      if (b._score !== a._score) return b._score - a._score;
      return b._scores.text - a._scores.text;
    });

  const results: SearchResultRecipe[] = ranked.slice(0, requestedLimit).map((recipe) => ({
    id: recipe.id,
    name_mn: recipe.name_mn,
    category: recipe.category,
    categories: recipe.categories,
    meal_type: recipe.meal_type,
    calories: recipe.calories,
    suitable_for: recipe.suitable_for,
    prep_minutes: recipe.prep_minutes,
    difficulty: recipe.difficulty,
    image_url: recipe.image_url,
    description_mn: recipe.description_mn,
    similarity: recipe.similarity,
  }));

  const reasonMap = await buildReasons(query, results);
  for (const recipe of results) {
    const reason = reasonMap.get(recipe.id);
    if (reason) recipe.reason = reason;
  }

  if (user) await logAiRequest(user.id, "/api/ai/search");
  return NextResponse.json({
    recipes: results,
    query,
    ...(didTransliterate ? { transliterated_query: query } : {}),
    is_limited: !isPro,
  });
}
