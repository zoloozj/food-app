"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { CategoryChip } from "@/components/admin/CategoryChip";
import { EditGeneratedRecipeModal } from "@/components/admin/EditGeneratedRecipeModal";
import { RecipeReviewCard } from "@/components/admin/RecipeReviewCard";
import { RECIPE_CATEGORIES } from "@/lib/recipe-categories";
import { cn } from "@/lib/utils/cn";
import type { GeneratedRecipe, GenerateRecipesResponse, ImportRecipesResponse } from "@/types/generator";

const MEAL_TYPE_OPTIONS = [
  { value: "breakfast", label: "Өглөөний" },
  { value: "lunch", label: "Өдрийн" },
  { value: "dinner", label: "Оройн" },
  { value: "snack", label: "Зууш" },
];

type GeneratorState = "idle" | "loading" | "done" | "error";

export default function GeneratorPage() {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const [mealTypes, setMealTypes] = useState<string[]>([]);
  const [state, setState] = useState<GeneratorState>("idle");
  const [progress, setProgress] = useState(0);
  const [recipes, setRecipes] = useState<GeneratedRecipe[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const progressRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (state !== "loading") {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    progressRef.current = 0;
    const estimatedMs = count * 4500;
    const tickMs = 400;
    const increment = (tickMs / estimatedMs) * 90;

    intervalRef.current = setInterval(() => {
      progressRef.current = Math.min(progressRef.current + increment, 90);
      setProgress(Math.round(progressRef.current));
    }, tickMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [state, count]);

  function toggleCategory(catId: string) {
    setSelectedCategories(prev => {
      if (prev.includes(catId)) return prev.filter(c => c !== catId);
      if (prev.length >= 3) {
        toast.error('Хамгийн их 3 категори сонгох боломжтой');
        return prev;
      }
      // Check incompatible pairs
      const INCOMPATIBLE: [string, string][] = [['vegan', 'vegetarian']];
      for (const [a, b] of INCOMPATIBLE) {
        if ((catId === a && prev.includes(b)) || (catId === b && prev.includes(a))) {
          toast.warning('Vegan болон Vegetarian зэрэг сонгох шаардлагагүй — Vegan нь Vegetarian-ыг агуулна');
          return prev;
        }
      }
      return [...prev, catId];
    });
  }

  function toggleMealType(value: string) {
    setMealTypes((prev) => (prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]));
  }

  function toggleSelect(index: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  function selectAll() {
    setSelected(new Set(recipes.map((_, i) => i)));
  }

  function deselectAll() {
    setSelected(new Set());
  }

  function buildPreviewText(): string {
    if (selectedCategories.length === 0) return '';
    const labels = selectedCategories.map(id => RECIPE_CATEGORIES.find(c => c.id === id)?.label ?? id);
    if (selectedCategories.length === 1) return `${labels[0]} жор ${count} ширхэг үүсгэх`;
    return `${labels.join(' + ')} хослуулсан жор ${count} ширхэг үүсгэх`;
  }

  async function generate() {
    setProgress(0);
    setState("loading");
    try {
      const res = await fetch("/api/admin/generate-recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categories: selectedCategories,
          count,
          meal_types: mealTypes.length > 0 ? mealTypes : undefined,
          language: "mn",
        }),
      });

      const data = (await res.json()) as GenerateRecipesResponse & { error?: string };

      if (!res.ok || data.error) {
        toast.error(data.error ?? "Жор үүсгэхэд алдаа гарлаа");
        setState("error");
        return;
      }

      setRecipes(data.recipes);
      setSelected(new Set(data.recipes.map((_, i) => i)));
      setProgress(100);
      setState("done");
    } catch {
      toast.error("Сервертэй холбогдоход алдаа гарлаа");
      setState("error");
    }
  }

  async function importSelected() {
    const selectedRecipes = recipes.filter((_, i) => selected.has(i));
    if (selectedRecipes.length === 0) return;

    setImporting(true);
    try {
      const res = await fetch("/api/admin/import-recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipes: selectedRecipes }),
      });

      const data = (await res.json()) as ImportRecipesResponse & { error?: string };

      if (!res.ok || data.error) {
        toast.error(data.error ?? "Импортлоход алдаа гарлаа");
        return;
      }

      toast.success(`${data.imported} жор амжилттай нэмэгдлээ${data.skipped > 0 ? `, ${data.skipped} давхцсан алгассан` : ""}`);
      setRecipes([]);
      setSelected(new Set());
      setState("idle");
      setProgress(0);
    } catch {
      toast.error("Сервертэй холбогдоход алдаа гарлаа");
    } finally {
      setImporting(false);
    }
  }

  function removeRecipe(index: number) {
    setRecipes((prev) => prev.filter((_, i) => i !== index));
    setSelected((prev) => {
      const next = new Set<number>();
      for (const idx of prev) {
        if (idx < index) next.add(idx);
        else if (idx > index) next.add(idx - 1);
      }
      return next;
    });
  }

  function updateRecipe(index: number, updated: GeneratedRecipe) {
    setRecipes((prev) => prev.map((r, i) => (i === index ? updated : r)));
  }

  const estimatedCost = (count * 0.01 * (1 + 0.2 * Math.max(0, selectedCategories.length - 1))).toFixed(2);
  const selectedCount = selected.size;
  const editingRecipe = editingIndex !== null ? (recipes[editingIndex] ?? null) : null;
  const previewText = buildPreviewText();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-950">AI Жор Үүсгэгч</h1>
        <p className="mt-2 text-sm text-gray-600">Claude AI ашиглан автоматаар жорууд үүсгэж, DB-д нэмнэ</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* LEFT PANEL */}
        <aside className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
          <div>
            <h2 className="text-sm font-semibold text-gray-950">Категори сонгох (нэг эсвэл олныг)</h2>
            <p className="mt-0.5 text-xs text-gray-500">2 категори сонговол хослуулсан жор үүснэ</p>

            {/* Selected category chips */}
            {selectedCategories.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedCategories.map(catId => {
                  const cat = RECIPE_CATEGORIES.find(c => c.id === catId);
                  if (!cat) return null;
                  return (
                    <CategoryChip
                      key={catId}
                      emoji={cat.emoji}
                      label={cat.label}
                      onRemove={() => toggleCategory(catId)}
                    />
                  );
                })}
              </div>
            )}          

            {/* Category grid */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {RECIPE_CATEGORIES.map((cat) => {
                const isSelected = selectedCategories.includes(cat.id);
                return (
                  <button
                    className={cn(
                      "relative flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs font-medium transition",
                      isSelected
                        ? "border-orange-400 bg-orange-50 text-orange-700"
                        : "border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50",
                    )}
                    key={cat.id}
                    onClick={() => toggleCategory(cat.id)}
                    type="button"
                  >
                    {isSelected && (
                      <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-orange-400 text-[9px] text-white font-bold">
                        ✓
                      </span>
                    )}
                    <span className="text-lg">{cat.emoji}</span>
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-950">Тоо</h2>
              <span className="text-sm font-semibold text-orange-600">{count}</span>
            </div>
            <input
              className="mt-3 w-full accent-orange-500"
              max={20}
              min={5}
              onChange={(e) => setCount(Number(e.target.value))}
              step={1}
              type="range"
              value={count}
            />
            <div className="mt-1 flex justify-between text-xs text-gray-400">
              <span>5</span>
              <span>20</span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-950">Хоолны төрөл (заавал биш)</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {MEAL_TYPE_OPTIONS.map((opt) => (
                <label className="flex items-center gap-2 text-sm text-gray-700" key={opt.value}>
                  <input
                    checked={mealTypes.includes(opt.value)}
                    className="h-4 w-4 accent-orange-500"
                    onChange={() => toggleMealType(opt.value)}
                    type="checkbox"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {previewText && (
            <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
              {previewText}
            </div>
          )}

          <div className="rounded-lg bg-orange-50 px-3 py-2 text-xs text-orange-700">
            Тооцоолсон зардал: <span className="font-semibold">~${estimatedCost}</span>
          </div>

          <button
            className="w-full rounded-lg bg-orange-500 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
            disabled={state === "loading" || importing || selectedCategories.length === 0}
            onClick={generate}
            type="button"
          >
            {state === "loading" ? "Үүсгэж байна..." : "🤖 AI-аар үүсгэх"}
          </button>
        </aside>

        {/* RIGHT PANEL */}
        <div className="space-y-4">
          {state === "idle" && (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white text-sm text-gray-400">
              Категори сонгоод AI-аар үүсгэх дарна уу
            </div>
          )}

          {state === "loading" && (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
              <p className="text-sm font-medium text-gray-700">
                {progress < 90 ? `${Math.floor((progress / 90) * count)}/` : `${count}/`}
                {count} жор үүсгэж байна...
              </p>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-gray-400">{progress}%</p>
            </div>
          )}

          {state === "error" && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
              Жор үүсгэхэд алдаа гарлаа. Дахин оролдоно уу.
            </div>
          )}

          {state === "done" && recipes.length > 0 && (
            <>
              <div className="space-y-3">
                {recipes.map((recipe, index) => (
                  <RecipeReviewCard
                    isSelected={selected.has(index)}
                    key={`${recipe.name_mn}-${index}`}
                    onChange={(updated) => updateRecipe(index, updated)}
                    onEdit={() => setEditingIndex(index)}
                    onRemove={() => removeRecipe(index)}
                    onToggleSelect={() => toggleSelect(index)}
                    recipe={recipe}
                  />
                ))}
              </div>

              <div className="sticky bottom-0 rounded-xl border border-gray-200 bg-white p-4 shadow-md">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-700">{selectedCount} жор сонгогдсон</span>
                    <button className="text-xs font-medium text-orange-600 hover:underline" onClick={selectAll} type="button">
                      Бүгдийг сонгох
                    </button>
                    <button className="text-xs font-medium text-gray-500 hover:underline" onClick={deselectAll} type="button">
                      Болих
                    </button>
                  </div>
                  <button
                    className="rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-green-300"
                    disabled={selectedCount === 0 || importing}
                    onClick={importSelected}
                    type="button"
                  >
                    {importing ? "Нэмж байна..." : `✅ Сонгосныг нэмэх (${selectedCount})`}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {editingRecipe !== null && editingIndex !== null && (
        <EditGeneratedRecipeModal
          onClose={() => setEditingIndex(null)}
          onSave={(updated) => {
            updateRecipe(editingIndex, updated);
            setEditingIndex(null);
          }}
          recipe={editingRecipe}
        />
      )}
    </div>
  );
}
