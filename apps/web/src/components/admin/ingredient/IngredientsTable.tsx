"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteIngredient } from "@/app/admin/ingredients/actions";
import { cn } from "@/lib/utils/cn";
import type { Ingredient } from "@/types/database";

const categoryLabels: Record<string, string> = {
  meat: "Мах",
  vegetable: "Ногоо",
  dairy: "Сүүн бүтээгдэхүүн",
  grain: "Үр тариа",
  fruit: "Жимс",
  spice: "Халамц",
  oil: "Тос",
  other: "Бусад",
};

export function IngredientsTable({ ingredients }: { ingredients: Ingredient[] }) {
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const filtered = useMemo(
    () => ingredients.filter((ingredient) => ingredient.name_mn.toLowerCase().includes(query.trim().toLowerCase())),
    [ingredients, query],
  );

  function handleDelete(id: string) {
    if (!window.confirm("Энэ орцыг устгах уу?")) return;

    startTransition(async () => {
      try {
        await deleteIngredient(id);
        toast.success("Орц устлаа");
      } catch {
        toast.error("Орц устгахад алдаа гарлаа");
      }
    });
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 p-4">
        <input
          className="w-full max-w-sm rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Орц хайх..."
          type="search"
          value={query}
        />
      </div>

      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Монгол нэр</th>
            <th className="px-4 py-3">Ангилал</th>
            <th className="px-4 py-3">Калори/100г</th>
            <th className="px-4 py-3">Уураг/100г</th>
            <th className="px-4 py-3">Нүүрс ус/100г</th>
            <th className="px-4 py-3">Аллерген</th>
            <th className="px-4 py-3">Үйлдэл</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {filtered.map((ingredient) => (
            <tr key={ingredient.id}>
              <td className="px-4 py-3 font-medium text-gray-950">{ingredient.name_mn}</td>
              <td className="px-4 py-3 text-gray-600">{categoryLabels[ingredient.category] ?? "Бусад"}</td>
              <td className="px-4 py-3 text-gray-600">{ingredient.calories_per_100g}</td>
              <td className="px-4 py-3 text-gray-600">{ingredient.protein_per_100g}</td>
              <td className="px-4 py-3 text-gray-600">{ingredient.carbs_per_100g}</td>
              <td className="px-4 py-3">
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-medium",
                    ingredient.is_allergen ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600",
                  )}
                >
                  {ingredient.is_allergen ? "Тийм" : "Үгүй"}
                </span>
              </td>
              <td className="space-x-3 px-4 py-3">
                <Link className="font-medium text-orange-600 hover:text-orange-700" href={`/admin/ingredients/${ingredient.id}/edit`}>
                  Засах
                </Link>
                <button className="font-medium text-red-600 hover:text-red-700" disabled={isPending} onClick={() => handleDelete(ingredient.id)} type="button">
                  Устгах
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {filtered.length === 0 ? <div className="p-8 text-center text-sm text-gray-500">Орц олдсонгүй</div> : null}
    </div>
  );
}
