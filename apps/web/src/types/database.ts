export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type RecipeCategory = "mongol" | "vegan" | "vegetarian" | "italian" | "asian" | "indian" | "fitness" | "kids" | "world" | "pastry" | "drinks";
export type Goal = "lose_weight" | "gain_weight" | "maintain" | "fitness";
export type Difficulty = "easy" | "medium" | "hard";
export type SubscriptionTier = "free" | "pro" | "business";
export type IngredientCategory = "meat" | "vegetable" | "dairy" | "grain" | "fruit" | "spice" | "oil" | "other";
export type ActivityLevel = "low" | "medium" | "high";

export interface Recipe {
  id: string;
  name_mn: string;
  name_en: string | null;
  category: RecipeCategory;
  categories: RecipeCategory[];
  meal_type: MealType;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  suitable_for: string[];
  avoid_if: string[];
  prep_minutes: number;
  difficulty: Difficulty;
  image_url: string | null;
  description_mn: string | null;
  instructions_mn: string | null;
  is_published: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface Ingredient {
  id: string;
  name_mn: string;
  name_en: string | null;
  category: IngredientCategory;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  is_allergen: boolean;
  store_section: string | null;
}

export interface RecipeIngredient {
  id: string;
  recipe_id: string;
  ingredient_id: string;
  amount: number;
  unit: string;
  notes_mn: string | null;
}

export interface RecipeStep {
  id: string;
  recipe_id: string;
  step_number: number;
  instruction_mn: string;
  duration_minutes: number | null;
  image_url: string | null;
}

export interface UserProfile {
  id: string;
  age: number;
  weight_kg: number;
  height_cm: number;
  goal: Goal | null;
  conditions: string[];
  allergies: string[];
  activity_level: ActivityLevel | null;
  subscription_tier: SubscriptionTier;
  created_at: string;
}

export interface MealLog {
  id: string;
  user_id: string;
  recipe_id: string;
  eaten_at: string;
  portion_size: number;
  rating: number | null;
  notes: string | null;
}

export interface AiRequestLog {
  id: string;
  user_id: string;
  endpoint: string;
  created_at: string;
}

type GeneratedColumn = "id" | "created_at" | "updated_at";

type Insert<T extends { id: string }> = Omit<T, Extract<keyof T, GeneratedColumn>> &
  Partial<Pick<T, Extract<keyof T, GeneratedColumn>>>;

type Update<T> = Partial<T>;

type Table<Row, InsertRow = Row, UpdateRow = Partial<Row>> = {
  Row: Row & Record<string, unknown>;
  Insert: InsertRow & Record<string, unknown>;
  Update: UpdateRow & Record<string, unknown>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      recipes: Table<Recipe, Insert<Recipe>, Update<Recipe>>;
      ingredients: Table<Ingredient, Insert<Ingredient>, Update<Ingredient>>;
      recipe_ingredients: Table<RecipeIngredient, Insert<RecipeIngredient>, Update<RecipeIngredient>>;
      recipe_steps: Table<RecipeStep, Insert<RecipeStep>, Update<RecipeStep>>;
      user_profiles: Table<UserProfile, Insert<UserProfile>, Update<UserProfile>>;
      meal_logs: Table<MealLog, Insert<MealLog>, Update<MealLog>>;
      ai_request_logs: Table<AiRequestLog, Insert<AiRequestLog>, Update<AiRequestLog>>;
      meal_plans: Table<MealPlan, Insert<MealPlan>, Update<MealPlan>>;
      meal_plan_logs: Table<MealPlanLog, Insert<MealPlanLog>, Update<MealPlanLog>>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type ApiResponse<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
    };

export type RecommendRecipe = {
  id?: string;
  name_mn: string;
  calories?: number;
  reason?: string;
  tip?: string;
};

export type RecommendResponse = {
  recipes?: RecommendRecipe[];
  recommendations?: RecommendRecipe[];
  message?: string;
  error?: string;
};

export type MealPlanDay = {
  date: string;
  breakfast: Recipe | null;
  lunch: Recipe | null;
  dinner: Recipe | null;
  snack: Recipe | null;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
};

// DB-д хадгалагдах дэглэмийн нэг өдрийн бүтэц
export type StoredPlannedMeal = {
  recipe_id: string;
  reason: string;
  name_mn?: string;
};

export type StoredPlanDay = {
  date: string;
  breakfast: StoredPlannedMeal;
  lunch: StoredPlannedMeal;
  dinner: StoredPlannedMeal;
  total_calories: number;
};

export interface MealPlan {
  id: string;
  user_id: string;
  name_mn: string;
  days: 7 | 30;
  goal: Goal | null;
  plan: StoredPlanDay[];
  is_active: boolean;
  starts_at: string;
  expires_at: string;
  generated_at: string;
  generated_by_ai: boolean;
  meals_completed: number;
  total_meals: number;
  created_at: string;
  updated_at: string | null;
}

export interface MealPlanLog {
  id: string;
  meal_plan_id: string;
  user_id: string;
  recipe_id: string | null;
  meal_type: MealType;
  scheduled_date: string;
  is_completed: boolean;
  completed_at: string | null;
  rating: number | null;
  notes: string | null;
  created_at: string;
}
