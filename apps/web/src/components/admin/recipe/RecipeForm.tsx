"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { createRecipe, updateRecipe, type RecipeInsert } from "@/app/admin/recipes/actions";
import { Input, Select, Textarea } from "@/components/admin/FormFields";
import { ImageUpload } from "@/components/admin/recipe/ImageUpload";
import { RecipeCheckboxGroup, type ConditionOption } from "@/components/admin/recipe/RecipeCheckboxGroup";
import { formatRecipeCategory } from "@/lib/utils/format";
import type { Recipe } from "@/types/database";

const CATEGORY_ENUM = ["mongol", "vegan", "vegetarian", "italian", "asian", "indian", "fitness", "kids", "world", "pastry", "drinks"] as const;

const schema = z.object({
  name_mn: z.string().min(1, "Нэр оруулна уу"),
  name_en: z.string().optional(),
  category: z.enum(CATEGORY_ENUM),
  categories: z.array(z.enum(CATEGORY_ENUM)).min(1, "Нэг категори заавал сонгоно уу").max(3, "Хамгийн их 3 категори"),
  meal_type: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  calories: z.number().min(0),
  protein_g: z.number().min(0),
  carbs_g: z.number().min(0),
  fat_g: z.number().min(0),
  prep_minutes: z.number().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  description_mn: z.string().optional(),
  instructions_mn: z.string().optional(),
  suitable_for: z.array(z.string()),
  avoid_if: z.array(z.string()),
  is_published: z.boolean(),
});

type RecipeFormValues = z.infer<typeof schema>;
type ArrayField = "suitable_for" | "avoid_if" | "categories";

type RecipeFormProps = {
  recipe?: Recipe;
  backUrl?: string;
};

const recipeCategoryOptions = [...CATEGORY_ENUM];

const categoryConditionOptions: ConditionOption[] = [
  { value: "mongol", label: "Монгол" },
  { value: "vegan", label: "Веган" },
  { value: "vegetarian", label: "Цагаан хоол" },
  { value: "italian", label: "Итали" },
  { value: "asian", label: "Ази" },
  { value: "indian", label: "Энэтхэг" },
  { value: "fitness", label: "Фитнес" },
  { value: "kids", label: "Хүүхэд" },
  { value: "world", label: "Дэлхий" },
  { value: "pastry", label: "Нарийн боов" },
  { value: "drinks", label: "Ундаа" },
];

const conditionOptions: ConditionOption[] = [
  { value: "general", label: "Ерөнхий" },
  { value: "diabetes", label: "Чихрийн шижин" },
  { value: "weight_loss", label: "Жин хасах" },
  { value: "fitness", label: "Фитнес" },
  { value: "hypertension", label: "Цусны даралт" },
  { value: "anemia", label: "Цус багадалт" },
];

function defaults(recipe?: Recipe): RecipeFormValues {
  return {
    name_mn: recipe?.name_mn ?? "",
    name_en: recipe?.name_en ?? "",
    category: recipe?.category ?? "mongol",
    categories: recipe?.categories?.length ? recipe.categories : [recipe?.category ?? "mongol"],
    meal_type: recipe?.meal_type ?? "lunch",
    calories: recipe?.calories ?? 0,
    protein_g: recipe?.protein_g ?? 0,
    carbs_g: recipe?.carbs_g ?? 0,
    fat_g: recipe?.fat_g ?? 0,
    prep_minutes: recipe?.prep_minutes ?? 30,
    difficulty: recipe?.difficulty ?? "easy",
    description_mn: recipe?.description_mn ?? "",
    instructions_mn: recipe?.instructions_mn ?? "",
    suitable_for: recipe?.suitable_for ?? ["general"],
    avoid_if: recipe?.avoid_if ?? [],
    is_published: recipe?.is_published ?? false,
  };
}

export function RecipeForm({ recipe, backUrl = "/admin/recipes" }: RecipeFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(recipe?.image_url ?? null);
  const form = useForm<RecipeFormValues>({ resolver: zodResolver(schema), defaultValues: defaults(recipe) });
  const { register, control, handleSubmit, setValue, formState } = form;
  const suitableFor = useWatch({ control, name: "suitable_for" });
  const avoidIf = useWatch({ control, name: "avoid_if" });
  const selectedCategories = useWatch({ control, name: "categories" });

  function toggleArray(field: ArrayField, value: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const current = form.getValues(field) as any[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setValue(field, (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]) as any);
  }

  async function onSubmit(values: RecipeFormValues) {
    setLoading(true);
    const payload: RecipeInsert = {
      ...values,
      name_en: values.name_en || null,
      description_mn: values.description_mn || null,
      instructions_mn: values.instructions_mn || null,
      image_url: imageUrl,
      view_count: recipe?.view_count ?? 0,
    };

    try {
      if (recipe) await updateRecipe(recipe.id, payload);
      else await createRecipe(payload);
      toast.success(recipe ? "Жор шинэчлэгдлээ" : "Жор нэмэгдлээ");
      router.push(backUrl);
      router.refresh();
    } catch {
      toast.error("Жор хадгалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <p className="mb-2 text-sm font-semibold text-gray-700">Жорын зураг</p>
        <ImageUpload onChange={setImageUrl} recipeId={recipe?.id} value={imageUrl} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <Input label="Монгол нэр" error={formState.errors.name_mn?.message} {...register("name_mn")} />
          <Input label="Англи нэр" {...register("name_en")} />
          <Select label="Үндсэн категори" {...register("category")}>
            {recipeCategoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {formatRecipeCategory(cat)}
              </option>
            ))}
          </Select>
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">
              Категориуд (1–3 сонгоно уу)
              {formState.errors.categories && (
                <span className="ml-2 text-xs text-red-500">{formState.errors.categories.message}</span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {categoryConditionOptions.map((opt) => {
                const active = selectedCategories?.includes(opt.value as never);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleArray("categories", opt.value)}
                    className={`rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 bg-white text-gray-600 hover:border-emerald-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          <Select label="Хоолны төрөл" {...register("meal_type")}>
            <option value="breakfast">Өглөөний хоол</option>
            <option value="lunch">Өдрийн хоол</option>
            <option value="dinner">Оройн хоол</option>
            <option value="snack">Зууш</option>
          </Select>
          <Select label="Хүндрэл" {...register("difficulty")}>
            <option value="easy">Хялбар</option>
            <option value="medium">Дунд</option>
            <option value="hard">Хэцүү</option>
          </Select>
        </section>
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <Input label="Калори (ккал)" type="number" {...register("calories", { valueAsNumber: true })} />
          <Input label="Уураг (г)" type="number" step="0.01" {...register("protein_g", { valueAsNumber: true })} />
          <Input label="Нүүрс ус (г)" type="number" step="0.01" {...register("carbs_g", { valueAsNumber: true })} />
          <Input label="Өөх тос (г)" type="number" step="0.01" {...register("fat_g", { valueAsNumber: true })} />
          <Input label="Бэлтгэх хугацаа (мин)" type="number" {...register("prep_minutes", { valueAsNumber: true })} />
        </section>
      </div>
      <Textarea label="Тайлбар" {...register("description_mn")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <RecipeCheckboxGroup title="Тохирох нөхцөл" options={conditionOptions} values={suitableFor ?? []} onToggle={(v) => toggleArray("suitable_for", v)} />
        <RecipeCheckboxGroup title="Зайлсхийх нөхцөл" options={conditionOptions} values={avoidIf ?? []} onToggle={(v) => toggleArray("avoid_if", v)} />
      </div>
      <Textarea label="Хийх арга" rows={8} {...register("instructions_mn")} />
      <label className="flex items-center gap-3 text-sm font-medium text-gray-800">
        <input className="h-5 w-5 accent-orange-500" type="checkbox" {...register("is_published")} />
        Нийтлэх
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-orange-300" disabled={loading} type="submit">
          {loading ? "Хадгалж байна..." : "Хадгалах"}
        </button>
        <button
          className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300"
          disabled={loading}
          onClick={() => router.push(backUrl)}
          type="button"
        >
          Цуцлах
        </button>
      </div>
    </form>
  );
}
