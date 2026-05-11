// DEPLOY:
// supabase functions deploy generate-embedding
//
// SET SECRETS:
// supabase secrets set OPENAI_API_KEY=sk-...
// supabase secrets set FUNCTION_SECRET=$(openssl rand -hex 32)
//
// TEST:
// supabase functions invoke generate-embedding --body '{"recipe_id":"your-uuid"}'
//
// TRIGGER SQL (run in SQL editor after deploy):
// ALTER DATABASE postgres SET app.supabase_url = 'https://YOUR_PROJECT.supabase.co';
// ALTER DATABASE postgres SET app.supabase_anon_key = 'YOUR_ANON_KEY';
// ALTER DATABASE postgres SET app.function_secret = '<your_secret>';
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FUNCTION_SECRET = Deno.env.get("FUNCTION_SECRET")!

type RecipeEmbeddingSource = {
  name_mn: string;
  description_mn: string | null;
  suitable_for: string[];
  avoid_if: string[];
  meal_type: string;
  difficulty: string;
};

type EmbeddingRequestBody = {
  recipe_id?: string;
};

type OpenAiEmbeddingResponse = {
  data?: Array<{
    embedding?: number[];
  }>;
  error?: {
    message?: string;
  };
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  // Shared secret шалгах
  const secret = req.headers.get("x-function-secret");
  if (!FUNCTION_SECRET || secret !== FUNCTION_SECRET) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let body: EmbeddingRequestBody;

  try {
    body = (await req.json()) as EmbeddingRequestBody;
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  if (!body.recipe_id) {
    return jsonResponse({ error: "recipe_id is required" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const openAiApiKey = Deno.env.get("OPENAI_API_KEY");

  if (!supabaseUrl || !serviceRoleKey || !openAiApiKey) {
    return jsonResponse({ error: "Missing required environment variables" }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { data: recipe, error: recipeError } = await supabase
    .from("recipes")
    .select("name_mn, description_mn, suitable_for, avoid_if, meal_type, difficulty")
    .eq("id", body.recipe_id)
    .single<RecipeEmbeddingSource>();

  if (recipeError || !recipe) {
    return jsonResponse({ error: "Recipe not found" }, 404);
  }

  const text = [
    recipe.name_mn,
    recipe.description_mn ?? "",
    `Хоолны төрөл: ${recipe.meal_type}`,
    `Тохирох: ${recipe.suitable_for.join(", ")}`,
    `Зайлсхийх: ${recipe.avoid_if.join(", ")}`,
    `Хүндрэл: ${recipe.difficulty}`,
  ].join(" | ");

  const openAiRes = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAiApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text,
    }),
  });
  const openAiData = (await openAiRes.json()) as OpenAiEmbeddingResponse;
  const embedding = openAiData.data?.[0]?.embedding;

  if (!openAiRes.ok || !embedding) {
    return jsonResponse({ error: openAiData.error?.message ?? "OpenAI embedding failed" }, 502);
  }

  const { error: updateError } = await supabase.from("recipes").update({ embedding }).eq("id", body.recipe_id);

  if (updateError) {
    return jsonResponse({ error: "Failed to save embedding" }, 500);
  }

  return jsonResponse({ success: true, recipe_id: body.recipe_id });
});
