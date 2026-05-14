import Link from "next/link";
import { redirect } from "next/navigation";

import { RecipesTable, type RecipeListItem } from "@/components/admin/recipe/RecipesTable";
import { createAdminClient } from "@/lib/supabase/server";
import type { MealType, RecipeCategory } from "@/types/database";

const PAGE_SIZE = 10;

const mealTypes: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
const recipeCategories: RecipeCategory[] = ["mongol", "vegan", "vegetarian", "italian", "asian", "indian", "fitness", "kids", "world", "pastry", "drinks"];
const recipeStatuses = ["all", "published", "draft"] as const;

type RecipesSearchParams = Promise<Record<string, string | string[] | undefined>>;
type RecipeStatus = (typeof recipeStatuses)[number];

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function isRecipeStatus(value: string): value is RecipeStatus {
  return recipeStatuses.includes(value as RecipeStatus);
}

function isMealType(value: string): value is MealType {
  return mealTypes.includes(value as MealType);
}

function isRecipeCategory(value: string): value is RecipeCategory {
  return recipeCategories.includes(value as RecipeCategory);
}

function parsePage(value: string): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function recipesHref(params: { search: string; status: RecipeStatus; mealType: string; category: string; page: number }) {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set("search", params.search);
  if (params.status !== "all") searchParams.set("status", params.status);
  if (params.mealType) searchParams.set("meal_type", params.mealType);
  if (params.category) searchParams.set("category", params.category);
  if (params.page > 1) searchParams.set("page", String(params.page));
  const queryString = searchParams.toString();
  return queryString ? `/admin/recipes?${queryString}` : "/admin/recipes";
}

export default async function RecipesPage({ searchParams }: { searchParams: RecipesSearchParams }) {
  const params = await searchParams;
  const search = (firstParam(params.search) || firstParam(params.q)).trim();
  const statusParam = firstParam(params.status);
  const mealTypeParam = firstParam(params.meal_type);
  const categoryParam = firstParam(params.category);
  const status = isRecipeStatus(statusParam) ? statusParam : "all";
  const mealType = isMealType(mealTypeParam) ? mealTypeParam : "";
  const category = isRecipeCategory(categoryParam) ? categoryParam : "";
  const requestedPage = parsePage(firstParam(params.page));
  const from = (requestedPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = createAdminClient();
  let query = supabase
    .from("recipes")
    .select("id, name_mn, category, categories, meal_type, calories, is_published, created_at, image_url", { count: "exact" });

  if (status === "published") {
    query = query.eq("is_published", true);
  } else if (status === "draft") {
    query = query.eq("is_published", false);
  }

  if (search) {
    query = query.ilike("name_mn", `%${search}%`);
  }

  if (mealType) {
    query = query.eq("meal_type", mealType);
  }

  if (category) {
    query = query.contains("categories", [category]);
  }

  const { data: recipes, count } = await query.order("created_at", { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total > 0 && requestedPage > totalPages) {
    redirect(recipesHref({ search, status, mealType, category, page: totalPages }));
  }
  const currentPage = Math.min(requestedPage, totalPages);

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

      <RecipesTable
        initialFilters={{ status, mealType, category, search }}
        key={`${status}:${mealType}:${category}:${search}:${currentPage}`}
        recipes={(recipes ?? []) as RecipeListItem[]}
        totalCount={total}
      />

      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>
          Нийт {total} жор · Хуудас {currentPage}/{totalPages}
        </span>
        <div className="flex gap-2">
          <Link
            aria-disabled={currentPage <= 1}
            className={`rounded-lg border px-3 py-2 font-medium ${
              currentPage <= 1 ? "pointer-events-none border-gray-200 text-gray-300" : "border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
            href={recipesHref({ search, status, mealType, category, page: currentPage - 1 })}
          >
            Өмнөх
          </Link>
          <Link
            aria-disabled={currentPage >= totalPages}
            className={`rounded-lg border px-3 py-2 font-medium ${
              currentPage >= totalPages ? "pointer-events-none border-gray-200 text-gray-300" : "border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
            href={recipesHref({ search, status, mealType, category, page: currentPage + 1 })}
          >
            Дараах
          </Link>
        </div>
      </div>
    </div>
  );
}
