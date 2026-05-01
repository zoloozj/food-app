"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { createIngredient, updateIngredient, type IngredientInsert } from "@/app/admin/ingredients/actions";
import { Input, Select } from "@/components/admin/FormFields";
import type { Ingredient } from "@/types/database";

const schema = z.object({
  name_mn: z.string().min(1, "Нэр оруулна уу"),
  name_en: z.string().optional(),
  category: z.enum(["meat", "vegetable", "dairy", "grain", "fruit", "spice", "oil", "other"]),
  calories_per_100g: z.number().min(0),
  protein_per_100g: z.number().min(0),
  carbs_per_100g: z.number().min(0),
  fat_per_100g: z.number().min(0),
  is_allergen: z.boolean(),
  store_section: z.string().optional(),
});

type IngredientFormValues = z.infer<typeof schema>;

function defaults(ingredient?: Ingredient): IngredientFormValues {
  return {
    name_mn: ingredient?.name_mn ?? "",
    name_en: ingredient?.name_en ?? "",
    category: ingredient?.category ?? "other",
    calories_per_100g: ingredient?.calories_per_100g ?? 0,
    protein_per_100g: ingredient?.protein_per_100g ?? 0,
    carbs_per_100g: ingredient?.carbs_per_100g ?? 0,
    fat_per_100g: ingredient?.fat_per_100g ?? 0,
    is_allergen: ingredient?.is_allergen ?? false,
    store_section: ingredient?.store_section ?? "",
  };
}

export function IngredientForm({ ingredient }: { ingredient?: Ingredient }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState } = useForm<IngredientFormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults(ingredient),
  });

  async function onSubmit(values: IngredientFormValues) {
    setLoading(true);
    const payload: IngredientInsert = {
      ...values,
      name_en: values.name_en || null,
      store_section: values.store_section || null,
    };

    try {
      if (ingredient) await updateIngredient(ingredient.id, payload);
      else await createIngredient(payload);
      toast.success(ingredient ? "Орц шинэчлэгдлээ" : "Орц нэмэгдлээ");
      router.push("/admin/ingredients");
      router.refresh();
    } catch {
      toast.error("Орц хадгалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <Input label="Монгол нэр" error={formState.errors.name_mn?.message} {...register("name_mn")} />
        <Input label="Англи нэр" {...register("name_en")} />
        <Select label="Ангилал" {...register("category")}>
          <option value="meat">Мах</option>
          <option value="vegetable">Ногоо</option>
          <option value="dairy">Сүүн бүтээгдэхүүн</option>
          <option value="grain">Үр тариа</option>
          <option value="fruit">Жимс</option>
          <option value="spice">Халамц</option>
          <option value="oil">Тос</option>
          <option value="other">Бусад</option>
        </Select>
        <Input label="Дэлгүүрийн хэсэг" {...register("store_section")} />
      </section>

      <section className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 md:grid-cols-2">
        <Input label="Калори (100г тутам)" type="number" step="0.01" {...register("calories_per_100g", { valueAsNumber: true })} />
        <Input label="Уураг (г)" type="number" step="0.01" {...register("protein_per_100g", { valueAsNumber: true })} />
        <Input label="Нүүрс ус (г)" type="number" step="0.01" {...register("carbs_per_100g", { valueAsNumber: true })} />
        <Input label="Өөх тос (г)" type="number" step="0.01" {...register("fat_per_100g", { valueAsNumber: true })} />
      </section>

      <label className="flex items-center gap-3 text-sm font-medium text-gray-800">
        <input className="h-5 w-5 accent-orange-500" type="checkbox" {...register("is_allergen")} />
        Аллерген мөн үү?
      </label>
      <button className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-orange-300" disabled={loading} type="submit">
        {loading ? "Хадгалж байна..." : "Хадгалах"}
      </button>
    </form>
  );
}
