export type RecipeCategory =
  | "mongol"
  | "vegan"
  | "vegetarian"
  | "italian"
  | "asian"
  | "indian"
  | "fitness"
  | "kids"
  | "world";

export type GeneratedIngredient = {
  name_mn: string;
  amount: number;
  unit: string;
};

export type GeneratedRecipe = {
  name_mn: string;
  name_en: string;
  category: RecipeCategory;
  meal_type: "breakfast" | "lunch" | "dinner" | "snack";
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  suitable_for: string[];
  avoid_if: string[];
  prep_minutes: number;
  difficulty: "easy" | "medium" | "hard";
  description_mn: string;
  instructions_mn: string;
  ingredients: GeneratedIngredient[];
};

export type GenerateRecipesRequest = {
  category: RecipeCategory;
  count: number;
  meal_types?: string[];
  language: "mn";
};

export type GenerateRecipesResponse = {
  recipes: GeneratedRecipe[];
  generated_at: string;
  category: RecipeCategory;
  count: number;
};

export type ImportRecipesRequest = {
  recipes: GeneratedRecipe[];
};

export type ImportRecipesResponse = {
  imported: number;
  skipped: number;
};
