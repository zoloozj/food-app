"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteRecipe, deleteRecipes, setRecipesPublished, togglePublish } from "@/app/admin/recipes/actions";
import { cn } from "@/lib/utils/cn";
import { formatCalories, formatDateTime, formatMealType, formatRecipeCategory } from "@/lib/utils/format";
import type { Database, MealType, RecipeCategory } from "@/types/database";

export type RecipeListItem = Pick<
  Database["public"]["Tables"]["recipes"]["Row"],
  "id" | "name_mn" | "category" | "categories" | "meal_type" | "calories" | "is_published" | "created_at" | "image_url"
>;

type StatusFilter = "all" | "published" | "draft";

type RecipeFilters = {
  status: StatusFilter;
  mealType: MealType | "";
  category: RecipeCategory | "";
  search: string;
};

type RecipesTableProps = {
  recipes: RecipeListItem[];
  initialFilters: RecipeFilters;
  totalCount: number;
};

const mealTypes: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
const recipeCategories: RecipeCategory[] = ["mongol", "vegan", "vegetarian", "italian", "asian", "indian", "fitness", "kids", "world", "pastry", "drinks"];

export function RecipesTable({ recipes, initialFilters, totalCount }: RecipesTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(initialFilters.search);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const selectedIds = useMemo(() => recipes.filter((recipe) => selected.has(recipe.id)).map((recipe) => recipe.id), [recipes, selected]);
  const allSelected = recipes.length > 0 && recipes.every((recipe) => selected.has(recipe.id));
  const hasSelection = selectedIds.length > 0;
  const currentQueryString = searchParams.toString();

  const updateFilter = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      const normalizedValue = value?.trim() ?? null;

      if (key === "search") {
        params.delete("q");
      }

      if (normalizedValue === null || normalizedValue === "" || normalizedValue === "all") {
        params.delete(key);
      } else {
        params.set(key, normalizedValue);
      }

      params.delete("page");
      const queryString = params.toString();
      const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

      startTransition(() => {
        router.push(nextUrl);
      });
    },
    [pathname, router, searchParams, startTransition],
  );

  useEffect(() => {
    const normalizedSearch = search.trim();
    if (normalizedSearch === initialFilters.search) return;

    const timeoutId = window.setTimeout(() => {
      updateFilter("search", normalizedSearch || null);
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [initialFilters.search, search, updateFilter]);

  function toggleSelected(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function toggleAll() {
    setSelected((current) => {
      const next = new Set(current);
      if (allSelected) {
        recipes.forEach((recipe) => next.delete(recipe.id));
      } else {
        recipes.forEach((recipe) => next.add(recipe.id));
      }
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
  }

  function editHref(id: string) {
    return currentQueryString ? `/admin/recipes/${id}/edit?${currentQueryString}` : `/admin/recipes/${id}/edit`;
  }

  function handleDelete(id: string) {
    if (!window.confirm("Энэ жорыг устгах уу?")) return;
    startTransition(async () => {
      try {
        await deleteRecipe(id);
        setSelected((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        });
        toast.success("Жор устлаа");
        router.refresh();
      } catch {
        toast.error("Жор устгахад алдаа гарлаа");
      }
    });
  }

  function handleBulkDelete() {
    if (!hasSelection) return;
    if (!window.confirm(`${selectedIds.length} жорыг устгах уу?`)) return;
    startTransition(async () => {
      try {
        await deleteRecipes(selectedIds);
        clearSelection();
        toast.success(`${selectedIds.length} жор устлаа`);
        router.refresh();
      } catch {
        toast.error("Сонгосон жоруудыг устгахад алдаа гарлаа");
      }
    });
  }

  function handleToggle(id: string, current: boolean) {
    startTransition(async () => {
      try {
        await togglePublish(id, current);
        toast.success(current ? "Жор ноорог боллоо" : "Жор нийтлэгдлээ");
        router.refresh();
      } catch {
        toast.error("Төлөв солиход алдаа гарлаа");
      }
    });
  }

  function handleBulkPublish(isPublished: boolean) {
    if (!hasSelection) return;
    startTransition(async () => {
      try {
        await setRecipesPublished(selectedIds, isPublished);
        clearSelection();
        toast.success(isPublished ? `${selectedIds.length} жор нийтлэгдлээ` : `${selectedIds.length} жор ноорог боллоо`);
        router.refresh();
      } catch {
        toast.error("Сонгосон жоруудын төлөв солиход алдаа гарлаа");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          <button
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition",
              initialFilters.status === "all" ? "bg-white font-medium text-gray-950 shadow-sm" : "text-gray-600 hover:text-gray-900",
            )}
            onClick={() => updateFilter("status", "all")}
            type="button"
          >
            Бүгд
          </button>
          <button
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition",
              initialFilters.status === "published" ? "bg-white font-medium text-green-700 shadow-sm" : "text-gray-600 hover:text-gray-900",
            )}
            onClick={() => updateFilter("status", "published")}
            type="button"
          >
            Нийтлэгдсэн
          </button>
          <button
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition",
              initialFilters.status === "draft" ? "bg-white font-medium text-orange-700 shadow-sm" : "text-gray-600 hover:text-gray-900",
            )}
            onClick={() => updateFilter("status", "draft")}
            type="button"
          >
            Ноорог
          </button>
        </div>

        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
          onChange={(event) => updateFilter("meal_type", event.target.value)}
          value={initialFilters.mealType || "all"}
        >
          <option value="all">Бүх төрөл</option>
          {mealTypes.map((type) => (
            <option key={type} value={type}>
              {formatMealType(type)}
            </option>
          ))}
        </select>

        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
          onChange={(event) => updateFilter("category", event.target.value)}
          value={initialFilters.category || "all"}
        >
          <option value="all">Бүх категори</option>
          {recipeCategories.map((category) => (
            <option key={category} value={category}>
              {formatRecipeCategory(category)}
            </option>
          ))}
        </select>

        <input
          className="min-w-[200px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Нэрээр хайх..."
          type="search"
          value={search}
        />

        <button
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          onClick={() => {
            startTransition(() => {
              router.push(pathname);
            });
          }}
          type="button"
        >
          Цэвэрлэх
        </button>

        {isPending ? <div className="text-xs text-gray-500">Шүүж байна...</div> : null}
      </div>

      <div className="text-sm text-gray-500">{totalCount} жор олдлоо</div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-4">
          <span className="text-sm font-medium text-gray-700">{selectedIds.length} сонгосон</span>
          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-lg border border-green-200 px-3 py-2 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-300"
              disabled={!hasSelection || isPending}
              onClick={() => handleBulkPublish(true)}
              type="button"
            >
              Нийтлэх
            </button>
            <button
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-300"
              disabled={!hasSelection || isPending}
              onClick={() => handleBulkPublish(false)}
              type="button"
            >
              Ноороглох
            </button>
            <button
              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-300"
              disabled={!hasSelection || isPending}
              onClick={handleBulkDelete}
              type="button"
            >
              Устгах
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="w-12 px-4 py-3">
                  <input
                    aria-label="Бүгдийг сонгох"
                    checked={allSelected}
                    className="h-4 w-4 accent-orange-500"
                    disabled={recipes.length === 0 || isPending}
                    onChange={toggleAll}
                    type="checkbox"
                  />
                </th>
                <th className="w-16 px-4 py-3">Зураг</th>
                <th className="px-4 py-3">Нэр</th>
                <th className="px-4 py-3">Категори</th>
                <th className="px-4 py-3">Төрөл</th>
                <th className="px-4 py-3">Калори</th>
                <th className="px-4 py-3">Огноо</th>
                <th className="px-4 py-3">Төлөв</th>
                <th className="px-4 py-3">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recipes.map((recipe) => {
                const isSelected = selected.has(recipe.id);

                return (
                  <tr className={isSelected ? "bg-orange-50/50" : undefined} key={recipe.id}>
                    <td className="px-4 py-3">
                      <input
                        aria-label={`${recipe.name_mn} сонгох`}
                        checked={isSelected}
                        className="h-4 w-4 accent-orange-500"
                        disabled={isPending}
                        onChange={() => toggleSelected(recipe.id)}
                        type="checkbox"
                      />
                    </td>
                    <td className="px-4 py-3">
                      {recipe.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          alt={recipe.name_mn}
                          className="h-15 w-15 rounded-lg object-cover"
                          loading="lazy"
                          src={recipe.image_url}
                        />
                      ) : (
                        <div className="flex h-15 w-15 items-center justify-center rounded-lg bg-gray-100 text-2xl">🍽️</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-950">{recipe.name_mn}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {(recipe.categories?.length ? recipe.categories : [recipe.category])
                        .map(formatRecipeCategory)
                        .join(", ")}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatMealType(recipe.meal_type)}</td>
                    <td className="px-4 py-3 text-gray-600">{formatCalories(recipe.calories)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{formatDateTime(recipe.created_at)}</td>
                    <td className="px-4 py-3">
                      <button
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-medium",
                          recipe.is_published ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600",
                        )}
                        disabled={isPending}
                        onClick={() => handleToggle(recipe.id, recipe.is_published)}
                        type="button"
                      >
                        {recipe.is_published ? "Нийтлэгдсэн" : "Ноорог"}
                      </button>
                    </td>
                    <td className="space-x-3 px-4 py-3">
                      <Link className="font-medium text-orange-600 hover:text-orange-700" href={editHref(recipe.id)}>
                        Засах
                      </Link>
                      <button
                        className="font-medium text-red-600 hover:text-red-700 disabled:text-red-300"
                        disabled={isPending}
                        onClick={() => handleDelete(recipe.id)}
                        type="button"
                      >
                        Устгах
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {recipes.length === 0 ? <div className="p-8 text-center text-sm text-gray-500">Жор олдсонгүй</div> : null}
      </div>
    </div>
  );
}
