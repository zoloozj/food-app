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
  categories: string[];
  suitable_for: string[];
  avoid_if: string[];
  meal_type: string;
  difficulty: string;
  calories: number;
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
    .select("name_mn, description_mn, categories, suitable_for, avoid_if, meal_type, difficulty, calories")
    .eq("id", body.recipe_id)
    .single<RecipeEmbeddingSource>();

  if (recipeError || !recipe) {
    return jsonResponse({ error: "Recipe not found" }, 404);
  }

  const CATEGORY_MN: Record<string, string> = {
    mongol: "монгол уламжлалт хоол mongolian traditional",
    vegan: "веган ургамлан хоол vegan plant-based",
    vegetarian: "цагаан хоол мах багатай vegetarian",
    italian: "итали хоол паста ризотто italian pasta",
    asian: "ази хоол хятад япон тайланд asian chinese japanese thai",
    indian: "энэтхэг карри хоол indian curry",
    fitness: "фитнес уураг ихтэй тамирчид fitness protein high-protein",
    kids: "хүүхдэд тохирох амттай kids children",
    world: "дэлхийн хоол олон улс world international",
    pastry: "нарийн боов торт бялуу pastry cake dessert",
    drinks: "ундаа smoothie juice drinks",
    breakfast: "өглөөний хоол breakfast morning",
    lunch: "өдрийн хоол lunch midday",
    dinner: "оройн хоол dinner evening",
    snack: "зууш хөнгөн хоол snack light",
  };

  const SUITABLE_MN: Record<string, string> = {
    general: "ерөнхий general",
    vegan: "веган vegan",
    vegetarian: "цагаан vegetarian",
    fitness: "фитнес fitness",
    kids: "хүүхэд kids",
    diabetes: "чихрийн шижин diabetes",
  };

  const categories = recipe.categories.map((c) => CATEGORY_MN[c] ?? c).join(", ");
  const suitableFor = recipe.suitable_for.map((s) => SUITABLE_MN[s] ?? s).join(", ");
  const mealType = CATEGORY_MN[recipe.meal_type] ?? recipe.meal_type;

  const text = [
    recipe.name_mn,
    recipe.description_mn ?? "",
    `Ангилал: ${categories}`,
    `Хоолны цаг: ${mealType}`,
    `Тохирох: ${suitableFor}`,
    `Илчлэг: ${recipe.calories}ккал`,
    `Хүндрэл: ${recipe.difficulty}`,
  ].filter(Boolean).join(" | ");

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
