import Link from "next/link";
import { redirect } from "next/navigation";

import { RecipesTable, type RecipeListItem } from "@/components/admin/recipe/RecipesTable";
import { createAdminClient } from "@/lib/supabase/server";
import { formatMealType, formatRecipeCategory } from "@/lib/utils/format";
import type { MealType, RecipeCategory } from "@/types/database";

const PAGE_SIZE = 10;

const mealTypes: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
const recipeCategories: RecipeCategory[] = ["mongol", "vegan", "vegetarian", "italian", "asian", "indian", "fitness", "kids", "world"];

type RecipesSearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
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

function recipesHref(params: { q: string; mealType: string; category: string; page: number }) {
  const searchParams = new URLSearchParams();
  if (params.q) searchParams.set("q", params.q);
  if (params.mealType) searchParams.set("meal_type", params.mealType);
  if (params.category) searchParams.set("category", params.category);
  if (params.page > 1) searchParams.set("page", String(params.page));
  const queryString = searchParams.toString();
  return queryString ? `/admin/recipes?${queryString}` : "/admin/recipes";
}

export default async function RecipesPage({ searchParams }: { searchParams: RecipesSearchParams }) {
  const params = await searchParams;
  const q = firstParam(params.q).trim();
  const mealTypeParam = firstParam(params.meal_type);
  const categoryParam = firstParam(params.category);
  const mealType = isMealType(mealTypeParam) ? mealTypeParam : "";
  const category = isRecipeCategory(categoryParam) ? categoryParam : "";
  const requestedPage = parsePage(firstParam(params.page));
  const from = (requestedPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = createAdminClient();
  let query = supabase
    .from("recipes")
    .select("id, name_mn, category, meal_type, calories, is_published, created_at, image_url", { count: "exact" });

  if (q) {
    query = query.ilike("name_mn", `%${q}%`);
  }

  if (mealType) {
    query = query.eq("meal_type", mealType);
  }

  if (category) {
    query = query.eq("category", category);
  }

  const { data: recipes, count } = await query.order("created_at", { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total > 0 && requestedPage > totalPages) {
    redirect(recipesHref({ q, mealType, category, page: totalPages }));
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

      <form action="/admin/recipes" className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_180px_180px_auto_auto]">
        <input
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
          defaultValue={q}
          name="q"
          placeholder="Жор хайх..."
          type="search"
        />
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
          defaultValue={mealType}
          name="meal_type"
        >
          <option value="">Бүх төрөл</option>
          {mealTypes.map((type) => (
            <option key={type} value={type}>
              {formatMealType(type)}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
          defaultValue={category}
          name="category"
        >
          <option value="">Бүх категори</option>
          {recipeCategories.map((item) => (
            <option key={item} value={item}>
              {formatRecipeCategory(item)}
            </option>
          ))}
        </select>
        <button className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600" type="submit">
          Шүүх
        </button>
        <Link className="rounded-lg border border-gray-300 px-4 py-2 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50" href="/admin/recipes">
          Цэвэрлэх
        </Link>
      </form>

      <RecipesTable recipes={(recipes ?? []) as RecipeListItem[]} />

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
            href={recipesHref({ q, mealType, category, page: currentPage - 1 })}
          >
            Өмнөх
          </Link>
          <Link
            aria-disabled={currentPage >= totalPages}
            className={`rounded-lg border px-3 py-2 font-medium ${
              currentPage >= totalPages ? "pointer-events-none border-gray-200 text-gray-300" : "border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
            href={recipesHref({ q, mealType, category, page: currentPage + 1 })}
          >
            Дараах
          </Link>
        </div>
      </div>
    </div>
  );
}
