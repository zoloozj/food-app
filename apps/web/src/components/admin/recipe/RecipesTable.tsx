"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteRecipe, togglePublish } from "@/app/admin/recipes/actions";
import { cn } from "@/lib/utils/cn";
import { formatCalories, formatMealType } from "@/lib/utils/format";
import type { Database } from "@/types/database";

export type RecipeListItem = Pick<
  Database["public"]["Tables"]["recipes"]["Row"],
  "id" | "name_mn" | "meal_type" | "calories" | "is_published" | "created_at"
>;

type RecipesTableProps = {
  recipes: RecipeListItem[];
};

export function RecipesTable({ recipes }: RecipesTableProps) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => recipes.filter((recipe) => recipe.name_mn.toLowerCase().includes(query.trim().toLowerCase())),
    [query, recipes],
  );

  function handleDelete(id: string) {
    if (!window.confirm("Энэ жорыг устгах уу?")) return;
    startTransition(async () => {
      try {
        await deleteRecipe(id);
        toast.success("Жор устлаа");
      } catch {
        toast.error("Жор устгахад алдаа гарлаа");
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

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 p-4">
        <input
          className="w-full max-w-sm rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Жор хайх..."
          type="search"
          value={query}
        />
      </div>

      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Нэр</th>
            <th className="px-4 py-3">Төрөл</th>
            <th className="px-4 py-3">Калори</th>
            <th className="px-4 py-3">Төлөв</th>
            <th className="px-4 py-3">Үйлдэл</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {filtered.map((recipe) => (
            <tr key={recipe.id}>
              <td className="px-4 py-3 font-medium text-gray-950">{recipe.name_mn}</td>
              <td className="px-4 py-3 text-gray-600">{formatMealType(recipe.meal_type)}</td>
              <td className="px-4 py-3 text-gray-600">{formatCalories(recipe.calories)}</td>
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
                  className="font-medium text-red-600 hover:text-red-700"
                  disabled={isPending}
                  onClick={() => handleDelete(recipe.id)}
                  type="button"
                >
                  Устгах
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {filtered.length === 0 ? <div className="p-8 text-center text-sm text-gray-500">Жор олдсонгүй</div> : null}
    </div>
  );
}
