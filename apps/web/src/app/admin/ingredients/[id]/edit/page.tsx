import { notFound } from "next/navigation";

import { IngredientForm } from "@/components/admin/ingredient/IngredientForm";
import { createAdminClient } from "@/lib/supabase/server";
import type { Ingredient } from "@/types/database";

export default async function EditIngredientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const { data: ingredient } = await supabase.from("ingredients").select("*").eq("id", id).single();

  if (!ingredient) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-950">Орц засах</h1>
      <IngredientForm ingredient={ingredient as Ingredient} />
    </div>
  );
}
