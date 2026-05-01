"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export async function deleteRecipe(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/recipes");
}

export async function togglePublish(id: string, current: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").update({ is_published: !current }).eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/recipes");
}
