import { NextResponse, type NextRequest } from "next/server";

import type { MealType } from "@/types/database";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

type SearchRequestBody = {
  query?: string;
  meal_type?: string;
  limit?: number;
};

type OpenAiEmbeddingResponse = {
  data?: Array<{
    embedding?: number[];
  }>;
  error?: {
    message?: string;
  };
};

type SearchRecipe = {
  id: string;
  name_mn: string;
  meal_type: MealType;
  calories: number;
  suitable_for: string[];
  similarity: number;
};

type SearchRecipesRpc = (
  fn: "search_recipes_by_embedding",
  args: {
    query_embedding: number[];
    match_count: number;
    filter_meal_type: string | null;
  },
) => Promise<{ data: SearchRecipe[] | null; error: { message: string } | null }>;

function isMealType(value: unknown): value is MealType {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function normalizeLimit(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? Math.min(value, 20) : 5;
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const user = await getAuthenticatedUser(request, supabase);

  if (!user) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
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

  const openAiApiKey = process.env.OPENAI_API_KEY;

  
  if (!openAiApiKey) {
    return NextResponse.json({ error: "OpenAI тохиргоо дутуу байна" }, { status: 500 });
  }

  let queryEmbedding: number[] | undefined;

  try {
    const embeddingRes = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "text-embedding-3-small",
        input: query,
      }),
    });
    const embeddingData = (await embeddingRes.json()) as OpenAiEmbeddingResponse;

    queryEmbedding = embeddingData.data?.[0]?.embedding;

    if (!embeddingRes.ok || !queryEmbedding) {
      return NextResponse.json({ error: "Embedding үүсгэхэд алдаа гарлаа" }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Embedding үүсгэхэд алдаа гарлаа" }, { status: 502 });
  }

  let recipes: SearchRecipe[] | null;
  let error: { message: string } | null;

  try {
    const rpc = supabase.rpc as unknown as SearchRecipesRpc;
    const result = await rpc("search_recipes_by_embedding", {
      query_embedding: queryEmbedding,
      match_count: normalizeLimit(body.limit),
      filter_meal_type: isMealType(body.meal_type) ? body.meal_type : null,
    });

    recipes = result.data;
    error = result.error;
  } catch {
    return NextResponse.json({ error: "Semantic хайлт хийхэд алдаа гарлаа" }, { status: 500 });
  }

  if (error) {
    return NextResponse.json({ error: "Semantic хайлт хийхэд алдаа гарлаа" }, { status: 500 });
  }

  return NextResponse.json({ recipes: recipes ?? [], query });
}
