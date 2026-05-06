"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type RecipeInsert = Database["public"]["Tables"]["recipes"]["Insert"];
export type RecipeUpdate = Database["public"]["Tables"]["recipes"]["Update"];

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
  const { error } = await supabase.from("recipes").update({ is_published: !current }).eq("id", id);

  if (error) {
    throw new Error(error.message);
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

  revalidatePath("/admin/recipes");
}

export async function createRecipe(data: RecipeInsert) {
  await assertAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase.from("recipes").insert(data);

  if (error) {
    throw new Error(error.message);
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

  revalidatePath("/admin/recipes");
  revalidatePath(`/admin/recipes/${id}/edit`);
}
