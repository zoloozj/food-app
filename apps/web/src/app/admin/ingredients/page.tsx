import Link from "next/link";

import { IngredientsTable } from "@/components/admin/ingredient/IngredientsTable";
import { createAdminClient } from "@/lib/supabase/server";
import type { Ingredient } from "@/types/database";

export default async function IngredientsPage() {
  const supabase = createAdminClient();
  const { data: ingredients } = await supabase.from("ingredients").select("*").order("category").order("name_mn");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-950">Орцнууд</h1>
        <Link
          className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
          href="/admin/ingredients/new"
        >
          Орц нэмэх
        </Link>
      </div>

      <IngredientsTable ingredients={(ingredients ?? []) as Ingredient[]} />
    </div>
  );
}
