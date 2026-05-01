"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type IngredientInsert = Database["public"]["Tables"]["ingredients"]["Insert"];
export type IngredientUpdate = Database["public"]["Tables"]["ingredients"]["Update"];

export async function deleteIngredient(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("ingredients").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/ingredients");
}

export async function createIngredient(data: IngredientInsert) {
  const supabase = await createClient();
  const { error } = await supabase.from("ingredients").insert(data);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/ingredients");
}

export async function updateIngredient(id: string, data: IngredientUpdate) {
  const supabase = await createClient();
  const { error } = await supabase.from("ingredients").update(data).eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin/ingredients");
}
