"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteRecipe, deleteRecipes, setRecipesPublished, togglePublish } from "@/app/admin/recipes/actions";
import { cn } from "@/lib/utils/cn";
import { formatCalories, formatDateTime, formatMealType, formatRecipeCategory } from "@/lib/utils/format";
import type { Database } from "@/types/database";

export type RecipeListItem = Pick<
  Database["public"]["Tables"]["recipes"]["Row"],
  "id" | "name_mn" | "category" | "meal_type" | "calories" | "is_published" | "created_at" | "image_url"
>;

type RecipesTableProps = {
  recipes: RecipeListItem[];
};

export function RecipesTable({ recipes }: RecipesTableProps) {
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const selectedIds = useMemo(() => recipes.filter((recipe) => selected.has(recipe.id)).map((recipe) => recipe.id), [recipes, selected]);
  const allSelected = recipes.length > 0 && recipes.every((recipe) => selected.has(recipe.id));
  const hasSelection = selectedIds.length > 0;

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
      } catch {
        toast.error("Сонгосон жоруудын төлөв солиход алдаа гарлаа");
      }
    });
  }

  return (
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
                      <div className="flex h-15 w-15 items-center justify-center rounded-lg bg-gray-100 text-2xl">
                        🍽️
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-950">{recipe.name_mn}</td>
                  <td className="px-4 py-3 text-gray-600">{formatRecipeCategory(recipe.category)}</td>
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
                    <Link className="font-medium text-orange-600 hover:text-orange-700" href={`/admin/recipes/${recipe.id}/edit`}>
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
  );
}
