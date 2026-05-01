"use client";

import { cn } from "@/lib/utils/cn";

export type ConditionOption = {
  value: string;
  label: string;
};

type RecipeCheckboxGroupProps = {
  title: string;
  options: ConditionOption[];
  values: string[];
  onToggle: (value: string) => void;
};

export function RecipeCheckboxGroup({ title, options, values, onToggle }: RecipeCheckboxGroupProps) {
  return (
    <fieldset className="rounded-xl border border-gray-200 p-4">
      <legend className="px-1 text-sm font-medium text-gray-800">{title}</legend>
      <div className="mt-3 grid gap-2">
        {options.map((option) => (
          <label className="flex items-center gap-2 text-sm text-gray-700" key={option.value}>
            <input
              checked={values.includes(option.value)}
              className={cn("h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500")}
              onChange={() => onToggle(option.value)}
              type="checkbox"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
