"use client";

import { useState } from "react";

import { cn } from "@/lib/utils/cn";
import { formatCalories, formatMealType, formatPrepTime } from "@/lib/utils/format";
import type { GeneratedRecipe } from "@/types/generator";

type RecipeReviewCardProps = {
  recipe: GeneratedRecipe;
  isSelected: boolean;
  onToggleSelect: () => void;
  onChange: (updated: GeneratedRecipe) => void;
  onEdit: () => void;
  onRemove: () => void;
};

const DIFFICULTY_LABELS: Record<GeneratedRecipe["difficulty"], string> = {
  easy: "Хялбар",
  medium: "Дунд",
  hard: "Хэцүү",
};

export function RecipeReviewCard({ recipe, isSelected, onToggleSelect, onEdit, onRemove }: RecipeReviewCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={cn(
        "rounded-xl border bg-white shadow-sm transition",
        isSelected ? "border-orange-300" : "border-gray-200",
      )}
    >
      {/* HEADER */}
      <div className="flex items-center gap-3 p-4">
        <input
          checked={isSelected}
          className="h-4 w-4 shrink-0 accent-orange-500"
          onChange={onToggleSelect}
          type="checkbox"
        />

        <button
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
          onClick={() => setExpanded((v) => !v)}
          type="button"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-gray-950">{recipe.name_mn}</span>
              {recipe.name_en && <span className="text-xs text-gray-400">({recipe.name_en})</span>}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge color="orange">{formatCalories(recipe.calories)}</Badge>
              <Badge color="gray">{formatMealType(recipe.meal_type)}</Badge>
              <Badge color="gray">{DIFFICULTY_LABELS[recipe.difficulty]}</Badge>
              <Badge color="gray">{formatPrepTime(recipe.prep_minutes)}</Badge>
            </div>
          </div>
          <span className="mt-1 shrink-0 text-gray-400">{expanded ? "▲" : "▼"}</span>
        </button>
      </div>

      {/* EXPANDED BODY */}
      {expanded && (
        <div className="space-y-4 border-t border-gray-100 px-4 pb-4 pt-3">
          {recipe.description_mn && (
            <p className="text-sm text-gray-700">{recipe.description_mn}</p>
          )}

          {/* Макро */}
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-gray-50 p-3 text-center text-xs">
            <div>
              <p className="font-semibold text-gray-950">{recipe.protein_g}г</p>
              <p className="text-gray-500">Уураг</p>
            </div>
            <div>
              <p className="font-semibold text-gray-950">{recipe.carbs_g}г</p>
              <p className="text-gray-500">Нүүрс ус</p>
            </div>
            <div>
              <p className="font-semibold text-gray-950">{recipe.fat_g}г</p>
              <p className="text-gray-500">Өөх тос</p>
            </div>
          </div>

          {/* Орцууд */}
          {recipe.ingredients.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Орцууд</h4>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500">
                  <tr>
                    <th className="px-3 py-1.5 text-left">Нэр</th>
                    <th className="px-3 py-1.5 text-right">Хэмжээ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recipe.ingredients.map((ing, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5 text-gray-800">{ing.name_mn}</td>
                      <td className="px-3 py-1.5 text-right text-gray-600">
                        {ing.amount} {ing.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Заавар */}
          {recipe.instructions_mn && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Хийх арга</h4>
              <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{recipe.instructions_mn}</pre>
            </div>
          )}

          {/* Tags */}
          {recipe.suitable_for.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {recipe.suitable_for.map((tag) => (
                <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700" key={tag}>
                  ✓ {tag}
                </span>
              ))}
              {recipe.avoid_if.map((tag) => (
                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700" key={tag}>
                  ✗ {tag}
                </span>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              className="rounded-lg border border-gray-200 px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              onClick={onEdit}
              type="button"
            >
              ✏️ Засах
            </button>
            <button
              className="rounded-lg border border-red-200 px-4 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
              onClick={onRemove}
              type="button"
            >
              🗑️ Хасах
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Badge({ children, color }: { children: React.ReactNode; color: "orange" | "gray" }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium",
        color === "orange" ? "bg-orange-50 text-orange-700" : "bg-gray-100 text-gray-600",
      )}
    >
      {children}
    </span>
  );
}
