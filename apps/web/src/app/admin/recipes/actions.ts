"use server";

import { revalidatePath } from "next/cache";

import { buildRecipeEmbeddingText, generateEmbedding } from "@/lib/embedding";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type RecipeInsert = Database["public"]["Tables"]["recipes"]["Insert"];
export type RecipeUpdate = Database["public"]["Tables"]["recipes"]["Update"];

type RecipeForEmbedding = {
  id: string;
  name_mn: string;
  description_mn: string | null;
  categories: string[];
  meal_type: string;
  suitable_for: string[];
  difficulty: string;
  calories: number;
};

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Unauthorized");
  }

  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const userEmail = user.email?.toLowerCase() ?? "";

  if (!adminEmails.includes(userEmail)) {
    throw new Error("Forbidden");
  }
}

// Publish хийх үед embedding автоматаар үүсгэнэ (fire-and-forget, алдаа нийтлэхийг зогсоохгүй)
async function maybeGenerateEmbedding(supabase: ReturnType<typeof createAdminClient>, id: string) {
  try {
    const { data: recipe } = await supabase
      .from("recipes")
      .select("id, name_mn, description_mn, categories, meal_type, suitable_for, difficulty, calories")
      .eq("id", id)
      .single<RecipeForEmbedding>();

    if (!recipe) return;

    const text = buildRecipeEmbeddingText(recipe);
    const embedding = await generateEmbedding(text);
    if (!embedding) return;

    await supabase
      .from("recipes")
      .update({ embedding })
      .eq("id", id);
  } catch {
    // Embedding generation is non-fatal
  }
}

export async function deleteRecipe(id: string) {
  await assertAdmin();

  const supabase = createAdminClient();

  const { data: recipe } = await supabase.from("recipes").select("image_url").eq("id", id).single();

  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) throw new Error(error.message);

  if (recipe?.image_url) {
    const fileName = recipe.image_url.split("/").pop();
    if (fileName) {
      await supabase.storage.from("recipe-images").remove([fileName]);
    }
  }

  revalidatePath("/admin/recipes");
}

export async function deleteRecipes(ids: string[]) {
  await assertAdmin();

  if (ids.length === 0) return;

  const supabase = createAdminClient();

  const { data: recipesToDelete } = await supabase.from("recipes").select("image_url").in("id", ids);

  const { error } = await supabase.from("recipes").delete().in("id", ids);
  if (error) throw new Error(error.message);

  if (recipesToDelete) {
    const fileNames = recipesToDelete
      .map((r) => r.image_url?.split("/").pop())
      .filter((name): name is string => Boolean(name));
    if (fileNames.length > 0) {
      await supabase.storage.from("recipe-images").remove(fileNames);
    }
  }

  revalidatePath("/admin/recipes");
}

export async function togglePublish(id: string, current: boolean) {
  await assertAdmin();

  const supabase = createAdminClient();
  const willPublish = !current;
  const { error } = await supabase.from("recipes").update({ is_published: willPublish }).eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  // Нийтлэх үед embedding үүсгэнэ
  if (willPublish) {
    await maybeGenerateEmbedding(supabase, id);
  }

  revalidatePath("/admin/recipes");
}

export async function setRecipesPublished(ids: string[], isPublished: boolean) {
  await assertAdmin();

  if (ids.length === 0) {
    return;
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("recipes").update({ is_published: isPublished }).in("id", ids);

  if (error) {
    throw new Error(error.message);
  }

  // Нийтлэх үед бүх рецептэд embedding үүсгэнэ (зэрэг биш, ээлжлэн)
  if (isPublished) {
    for (const id of ids) {
      await maybeGenerateEmbedding(supabase, id);
    }
  }

  revalidatePath("/admin/recipes");
}

export async function createRecipe(data: RecipeInsert) {
  await assertAdmin();

  const supabase = createAdminClient();
  const { data: inserted, error } = await supabase.from("recipes").insert(data).select("id").single();

  if (error) {
    throw new Error(error.message);
  }

  // Шууд нийтэлж байвал embedding үүсгэнэ
  if (data.is_published && inserted?.id) {
    await maybeGenerateEmbedding(supabase, inserted.id);
  }

  revalidatePath("/admin/recipes");
}

export async function updateRecipe(id: string, data: RecipeUpdate) {
  await assertAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase.from("recipes").update(data).eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  // is_published болсон эсвэл агуулга өөрчлөгдсөн бол embedding шинэчилнэ
  if (data.is_published) {
    await maybeGenerateEmbedding(supabase, id);
  }

  revalidatePath("/admin/recipes");
  revalidatePath(`/admin/recipes/${id}/edit`);
}
