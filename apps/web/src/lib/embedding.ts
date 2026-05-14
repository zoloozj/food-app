const CATEGORY_MN: Record<string, string> = {
  mongol: "монгол уламжлалт хоол mongolian traditional",
  vegan: "веган ургамлан хоол vegan plant-based",
  vegetarian: "цагаан хоол мах багатай vegetarian",
  italian: "итали хоол паста ризотто italian pasta",
  asian: "ази хоол хятад япон тайланд asian chinese japanese thai",
  indian: "энэтхэг карри хоол indian curry",
  fitness: "фитнес уураг ихтэй тамирчид fitness protein high-protein",
  kids: "хүүхдэд тохирох амттай kids children",
  world: "дэлхийн хоол олон улс world international",
  pastry: "нарийн боов торт бялуу cookie pastry cake dessert",
  drinks: "ундаа smoothie сок juice drinks",
  breakfast: "өглөөний хоол breakfast morning",
  lunch: "өдрийн хоол lunch midday",
  dinner: "оройн хоол dinner evening",
  snack: "зууш хөнгөн хоол snack light",
};

const SUITABLE_MN: Record<string, string> = {
  general: "ерөнхий general",
  vegan: "веган vegan",
  vegetarian: "цагаан vegetarian",
  fitness: "фитнес fitness",
  kids: "хүүхэд kids",
  diabetes: "чихрийн шижин diabetes",
};

type EmbeddingSource = {
  name_mn: string;
  description_mn?: string | null;
  categories?: string[];
  meal_type?: string;
  suitable_for?: string[];
  difficulty?: string;
  calories?: number;
};

export function buildRecipeEmbeddingText(recipe: EmbeddingSource): string {
  const categories = (recipe.categories ?? []).map((c) => CATEGORY_MN[c] ?? c).join(", ");
  const suitableFor = (recipe.suitable_for ?? []).map((s) => SUITABLE_MN[s] ?? s).join(", ");
  const mealType = recipe.meal_type ? (CATEGORY_MN[recipe.meal_type] ?? recipe.meal_type) : "";

  return [
    recipe.name_mn,
    recipe.description_mn ?? "",
    categories ? `Ангилал: ${categories}` : "",
    mealType ? `Хоолны цаг: ${mealType}` : "",
    suitableFor ? `Тохирох: ${suitableFor}` : "",
    recipe.calories ? `Илчлэг: ${recipe.calories}ккал` : "",
    recipe.difficulty ? `Хүндрэл: ${recipe.difficulty}` : "",
  ]
    .filter(Boolean)
    .join(" | ");
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: "text-embedding-3-small", input: text }),
    });
    const data = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    return data.data?.[0]?.embedding ?? null;
  } catch {
    return null;
  }
}
