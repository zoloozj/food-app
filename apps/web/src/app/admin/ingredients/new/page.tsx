import { IngredientForm } from "@/components/admin/ingredient/IngredientForm";

export default function NewIngredientPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-950">Шинэ орц нэмэх</h1>
      <IngredientForm />
    </div>
  );
}
