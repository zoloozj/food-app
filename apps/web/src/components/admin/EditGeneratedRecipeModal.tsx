"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";
import type { GeneratedIngredient, GeneratedRecipe } from "@/types/generator";

type EditGeneratedRecipeModalProps = {
  recipe: GeneratedRecipe;
  onSave: (updated: GeneratedRecipe) => void;
  onClose: () => void;
};

const CONDITION_OPTIONS = [
  { value: "general", label: "Ерөнхий" },
  { value: "vegan", label: "Vegan" },
  { value: "vegetarian", label: "Цагаан хоол" },
  { value: "diabetes", label: "Чихрийн шижин" },
  { value: "weight_loss", label: "Жин хасах" },
  { value: "fitness", label: "Фитнес" },
  { value: "hypertension", label: "Цусны даралт" },
  { value: "anemia", label: "Цус багадалт" },
];

const inputCls =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500";

export function EditGeneratedRecipeModal({ recipe, onSave, onClose }: EditGeneratedRecipeModalProps) {
  const [draft, setDraft] = useState<GeneratedRecipe>({ ...recipe, ingredients: recipe.ingredients.map((i) => ({ ...i })) });
  const overlayRef = useRef<HTMLDivElement>(null);

  function set<K extends keyof GeneratedRecipe>(key: K, value: GeneratedRecipe[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function toggleTag(field: "suitable_for" | "avoid_if", value: string) {
    setDraft((prev) => {
      const current = prev[field];
      return {
        ...prev,
        [field]: current.includes(value) ? current.filter((t) => t !== value) : [...current, value],
      };
    });
  }

  function updateIngredient(idx: number, field: keyof GeneratedIngredient, value: string | number) {
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing, i) => (i === idx ? { ...ing, [field]: value } : ing)),
    }));
  }

  function addIngredient() {
    setDraft((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, { name_mn: "", amount: 100, unit: "г" }],
    }));
  }

  function removeIngredient(idx: number) {
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== idx),
    }));
  }

  function handleOverlayClick(e: React.MouseEvent) {
    if (e.target === overlayRef.current) onClose();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 py-10"
      onClick={handleOverlayClick}
      ref={overlayRef}
    >
      <div className="w-full max-w-2xl rounded-xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-950">Жор засах</h2>
          <button className="text-gray-400 hover:text-gray-700" onClick={onClose} type="button">
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-5">
          {/* Names */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Монгол нэр">
              <input className={inputCls} onChange={(e) => set("name_mn", e.target.value)} value={draft.name_mn} />
            </Field>
            <Field label="Англи нэр">
              <input className={inputCls} onChange={(e) => set("name_en", e.target.value)} value={draft.name_en} />
            </Field>
          </div>

          {/* Meal type + difficulty */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Хоолны төрөл">
              <select className={inputCls} onChange={(e) => set("meal_type", e.target.value as GeneratedRecipe["meal_type"])} value={draft.meal_type}>
                <option value="breakfast">Өглөөний</option>
                <option value="lunch">Өдрийн</option>
                <option value="dinner">Оройн</option>
                <option value="snack">Зууш</option>
              </select>
            </Field>
            <Field label="Хүндрэл">
              <select className={inputCls} onChange={(e) => set("difficulty", e.target.value as GeneratedRecipe["difficulty"])} value={draft.difficulty}>
                <option value="easy">Хялбар</option>
                <option value="medium">Дунд</option>
                <option value="hard">Хэцүү</option>
              </select>
            </Field>
          </div>

          {/* Macros */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="Калори">
              <input className={inputCls} min={0} onChange={(e) => set("calories", Number(e.target.value))} type="number" value={draft.calories} />
            </Field>
            <Field label="Уураг (г)">
              <input className={inputCls} min={0} onChange={(e) => set("protein_g", Number(e.target.value))} step="0.1" type="number" value={draft.protein_g} />
            </Field>
            <Field label="Нүүрс ус (г)">
              <input className={inputCls} min={0} onChange={(e) => set("carbs_g", Number(e.target.value))} step="0.1" type="number" value={draft.carbs_g} />
            </Field>
            <Field label="Өөх тос (г)">
              <input className={inputCls} min={0} onChange={(e) => set("fat_g", Number(e.target.value))} step="0.1" type="number" value={draft.fat_g} />
            </Field>
          </div>

          {/* Prep minutes */}
          <Field label="Бэлтгэх хугацаа (мин)">
            <input className={cn(inputCls, "max-w-32")} min={1} onChange={(e) => set("prep_minutes", Number(e.target.value))} type="number" value={draft.prep_minutes} />
          </Field>

          {/* Description */}
          <Field label="Тайлбар">
            <textarea className={inputCls} onChange={(e) => set("description_mn", e.target.value)} rows={2} value={draft.description_mn} />
          </Field>

          {/* Instructions */}
          <Field label="Хийх арга">
            <textarea className={inputCls} onChange={(e) => set("instructions_mn", e.target.value)} rows={5} value={draft.instructions_mn} />
          </Field>

          {/* Ingredients */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-800">Орцууд</span>
              <button
                className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200"
                onClick={addIngredient}
                type="button"
              >
                + Орц нэмэх
              </button>
            </div>
            <div className="space-y-2">
              {draft.ingredients.map((ing, idx) => (
                <div className="flex items-center gap-2" key={idx}>
                  <input
                    className={cn(inputCls, "flex-1")}
                    onChange={(e) => updateIngredient(idx, "name_mn", e.target.value)}
                    placeholder="Нэр"
                    value={ing.name_mn}
                  />
                  <input
                    className={cn(inputCls, "w-20")}
                    min={0}
                    onChange={(e) => updateIngredient(idx, "amount", Number(e.target.value))}
                    placeholder="Хэмжээ"
                    step="any"
                    type="number"
                    value={ing.amount}
                  />
                  <input
                    className={cn(inputCls, "w-16")}
                    onChange={(e) => updateIngredient(idx, "unit", e.target.value)}
                    placeholder="Нэгж"
                    value={ing.unit}
                  />
                  <button
                    className="shrink-0 text-red-400 hover:text-red-600"
                    onClick={() => removeIngredient(idx)}
                    type="button"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Suitable for / Avoid if */}
          <div className="grid gap-4 sm:grid-cols-2">
            <CheckboxGroup
              label="Тохирох нөхцөл"
              onChange={(v) => toggleTag("suitable_for", v)}
              options={CONDITION_OPTIONS}
              values={draft.suitable_for}
            />
            <CheckboxGroup
              label="Зайлсхийх нөхцөл"
              onChange={(v) => toggleTag("avoid_if", v)}
              options={CONDITION_OPTIONS}
              values={draft.avoid_if}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-gray-200 px-5 py-4">
          <button
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            onClick={onClose}
            type="button"
          >
            Болих
          </button>
          <button
            className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
            onClick={() => onSave(draft)}
            type="button"
          >
            Хадгалах
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-gray-800">
      {label}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function CheckboxGroup({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  values: string[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="rounded-xl border border-gray-200 p-4">
      <legend className="px-1 text-sm font-medium text-gray-800">{label}</legend>
      <div className="mt-3 grid gap-2">
        {options.map((opt) => (
          <label className="flex items-center gap-2 text-sm text-gray-700" key={opt.value}>
            <input
              checked={values.includes(opt.value)}
              className="h-4 w-4 accent-orange-500"
              onChange={() => onChange(opt.value)}
              type="checkbox"
            />
            {opt.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
