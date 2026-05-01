import { RecipeForm } from "@/components/admin/recipe/RecipeForm";

export default function NewRecipePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-950">Шинэ жор нэмэх</h1>
      <RecipeForm />
    </div>
  );
}
