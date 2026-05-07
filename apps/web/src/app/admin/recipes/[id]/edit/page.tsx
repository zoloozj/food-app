import Link from "next/link";
import { notFound } from "next/navigation";

import { RecipeForm } from "@/components/admin/recipe/RecipeForm";
import { createAdminClient } from "@/lib/supabase/server";
import type { Recipe } from "@/types/database";

type EditRecipeSearchParams = Promise<Record<string, string | string[] | undefined>>;

function buildBackUrl(searchParams: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item));
    } else if (value) {
      params.set(key, value);
    }
  });

  const queryString = params.toString();
  return queryString ? `/admin/recipes?${queryString}` : "/admin/recipes";
}

export default async function EditRecipePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: EditRecipeSearchParams;
}) {
  const { id } = await params;
  const search = await searchParams;
  const backUrl = buildBackUrl(search);
  const supabase = createAdminClient();
  const { data: recipe } = await supabase.from("recipes").select("*").eq("id", id).single();

  if (!recipe) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900" href={backUrl}>
        ← Жорын жагсаалт руу буцах
      </Link>
      <h1 className="text-2xl font-semibold text-gray-950">Жор засах</h1>
      <RecipeForm backUrl={backUrl} recipe={recipe as Recipe} />
    </div>
  );
}
