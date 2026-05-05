import Link from "next/link";

import { RecipesTable, type RecipeListItem } from "@/components/admin/recipe/RecipesTable";
import { createAdminClient } from "@/lib/supabase/server";

export default async function RecipesPage() {
  const supabase = createAdminClient();
  const { data: recipes } = await supabase
    .from("recipes")
    .select("id, name_mn, meal_type, calories, is_published, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-950">Жорууд</h1>
        <Link
          className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
          href="/admin/recipes/new"
        >
          Жор нэмэх
        </Link>
      </div>

      <RecipesTable recipes={(recipes ?? []) as RecipeListItem[]} />
    </div>
  );
}
