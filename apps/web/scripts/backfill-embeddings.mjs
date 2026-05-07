import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const envPath = resolve(process.cwd(), ".env.local");
  const env = {};
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    if (!line || line.trim().startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index === -1) continue;
    env[line.slice(0, index)] = line.slice(index + 1);
  }

  return env;
}

function buildEmbeddingText(recipe) {
  return [
    recipe.name_mn,
    recipe.description_mn ?? "",
    recipe.instructions_mn ?? "",
    `Хоолны төрөл: ${recipe.meal_type}`,
    `Тохирох: ${(recipe.suitable_for ?? []).join(", ")}`,
    `Зайлсхийх: ${(recipe.avoid_if ?? []).join(", ")}`,
    `Хүндрэл: ${recipe.difficulty}`,
  ].join(" | ");
}

async function createEmbedding(openAiApiKey, input) {
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAiApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input,
    }),
  });

  const data = await response.json();
  const embedding = data?.data?.[0]?.embedding;

  if (!response.ok || !Array.isArray(embedding)) {
    throw new Error(data?.error?.message ?? "OpenAI embedding failed");
  }

  return embedding;
}

async function main() {
  const env = loadEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const openAiApiKey = env.OPENAI_API_KEY;

  if (!supabaseUrl || !serviceRoleKey || !openAiApiKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or OPENAI_API_KEY in .env.local");
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: recipes, error } = await supabase
    .from("recipes")
    .select("id, name_mn, description_mn, instructions_mn, suitable_for, avoid_if, meal_type, difficulty")
    .eq("is_published", true)
    .is("embedding", null)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  if (!recipes || recipes.length === 0) {
    console.log("No published recipes need embeddings.");
    return;
  }

  console.log(`Backfilling embeddings for ${recipes.length} recipes...`);

  for (const recipe of recipes) {
    const embedding = await createEmbedding(openAiApiKey, buildEmbeddingText(recipe));
    const { error: updateError } = await supabase.from("recipes").update({ embedding }).eq("id", recipe.id);
    if (updateError) throw new Error(`${recipe.name_mn}: ${updateError.message}`);
    console.log(`✓ ${recipe.name_mn}`);
  }

  console.log("Done.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
