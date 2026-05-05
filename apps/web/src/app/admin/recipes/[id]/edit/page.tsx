import { notFound } from "next/navigation";

import { RecipeForm } from "@/components/admin/recipe/RecipeForm";
import { createAdminClient } from "@/lib/supabase/server";
import type { Recipe } from "@/types/database";

export default async function EditRecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const { data: recipe } = await supabase.from("recipes").select("*").eq("id", id).single();

  if (!recipe) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-950">Жор засах</h1>
      <RecipeForm recipe={recipe as Recipe} />
    </div>
  );
}
