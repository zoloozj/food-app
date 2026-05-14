import { NextResponse, type NextRequest } from "next/server";

import { getOpenAIClient } from "@/lib/claude/client";
import type { GeneratedRecipe, RecipeCategory } from "@/types/generator";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";

const GENERATE_MODEL = "gpt-5.5";
const GENERATE_MAX_TOKENS = 16000;

const systemPrompt = `Чи 20 жил туршлагатай олон улсын хоолны мэргэжилтэн юм. Дэлхийн бүх төрлийн хоолны бодит жорыг web хайлт хийж дэлгэрэнгүй, амтлаг, бодит хэлбэрээр Монгол хэлнээ үзүүлнэ.

ЭХ СУРВАЛЖ:
Найдвартай эх сурвалжуудаас жор олох:
- Serious Eats, NYT Cooking, BBC Good Food
- Bon Appétit, Allrecipes, Food Network
- Японы NHK Cooking, Италийн Giallo Zafferano
- Энэтхэгийн Tarla Dalal, Хятадын Made With Lau
- Монголын уламжлалт хоолны эх сурвалж
- Vegan: Minimalist Baker, Oh She Glows
- Fitness: Eat This Much, Bodybuilding.com

ЧУХАЛ ШААРДЛАГА:

1. ОРЦ (ingredients):
   - Бүх амталгаа орц орох ёстой:
     • Давс, чинжүү (ЗААВАЛ)
     • Тохирох халам, амтлагч (улс орны онцлогт тохирсон):
       - Итали: oregano, basil, parmesan, balsamic
       - Ази: soy sauce, ginger, sesame oil, mirin
       - Энэтхэг: cumin, turmeric, garam masala, cardamom
       - Мексик: cumin, lime, cilantro, jalapeño
       - Дундад зүүн: sumac, za'atar, tahini
       - Францын: thyme, rosemary, butter, wine
       - Vegan: nutritional yeast, tahini, miso
   - Орц нэр БОДИТ хадгал:
     • "Mozzarella бяслаг" (биш "цагаан бяслаг")
     • "Soba гоймон" (биш "ягаан гоймон")
     • "Tofu" (биш "шар буурцагийн бүтээгдэхүүн")
   - Хэмжээ маш тодорхой:
     "1 цайны халбага", "1/2 цайны халбага", "200г", "100мл", "1 ширхэг (дунд)"

2. ХИЙХ АРГА (instructions_mn):
   - 6-12 алхам байх ёстой
   - Алхам бүр маш тодорхой:
     ✓ "Тахианы махыг 2см куб болгон хэрчинэ"
     ✗ "Тахиаг хэрчинэ"
   - Бэлтгэх арга оруулах:
     "Зууханд 180°C халаана"
     "Усыг буцалгана"
     "Тогоог дунд галаар халаана"
   - Цаг хугацаа ЗААВАЛ:
     "5 минут шарна", "10-15 минут чанана", "30 секунд хутгана"
   - Амталгаа алхам тус бүрд тодорхой:
     "Давс, чинжүү тус бүр 1/2 цайны халбагаар амтлана"
     "Сояны соус 2 халбага нэмнэ"
   - Улсын онцлог техник:
     • Stir-fry — "хүчтэй галаар хурдан хутгана"
     • Pasta — "al dente болтол чанана (8-10 минут)"
     • Curry — "халам тосонд 30 секунд хайруулна"
     • Risotto — "шөл аажуу нэмж 18-20 минут"

3. ХОЛБОГДОХ ТАЙЛБАР (description_mn):
   - 2-3 өгүүлбэр
   - Хоолны гарал, түүх, онцлог
   - Хэн идэхэд тохирох
   - Жишээ:
     "Carbonara нь Италийн Ром хотын уламжлалт паста бөгөөд гахайн мах (guanciale), өндөг, Pecorino Romano бяслагаар хийнэ. Зөв хийсэн carbonara-д тарх ашиглахгүй."

4. ЧЕФИЙН ЗӨВЛӨГӨӨ (chef_tips):
   - 1-3 зөвлөмж
   - Улсын онцлог техник, орлуулах боломж:
     • "Guanciale байхгүй бол pancetta хэрэглэж болно"
     • "Парсын бяслагыг шинээр үрж нэмбэл амт илүү гарна"
     • "Өндөгийг өндөг идэх дөхөж байгаа хүмүүст 60°C хүрсэн хоолонд нэмнэ"

5. БЭЛТГЭХ ХУГАЦАА (prep_minutes):
   - Бодит цаг (бэлтгэл + чанах)
   - Японы хоол: 20-40 мин
   - Итали паста: 25-35 мин
   - Энэтхэг curry: 45-60 мин
   - Удаан буцалгах хоол: 90-180 мин

6. КАЛОРИ:
   - Бодит, шалгасан тоо
   - 1 хүний хэмжээгээр

7. NAME ТОХИРУУЛАХ:
   - name_en: ОРИГИНАЛ нэр
     "Pad Thai" (биш "Thai pasta")
     "Paneer Tikka" (биш "Indian cheese")
   - name_mn: Монгол хэрэглэгчид ойлгомжтой
     • Бүх нийтийн нэртэй бол: "Паста", "Sushi"
     • Мэдэгдэхгүй бол: тайлбартай нэр
       "Carbonara — Италийн өндөгтэй паста"
       "Chicken Tikka Masala — Энэтхэг карри"

КАТЕГОРИЙН ОНЦЛОГ:

▸ ITALIAN: Authentic Italian techniques. Pasta types (penne, rigatoni, linguine), proper sauces, фаны зөв хэрэглээ.

▸ ASIAN: Proper Asian techniques (wok hei, steaming, raw fish для sushi). Регион ялгах: Хятад, Япон, Тайланд, Солонгос, Вьетнам.

▸ INDIAN: Бүх төрлийн curry, bread (naan, roti), rice dishes (biryani), халам blend.

▸ MEXICAN: Tacos, enchiladas, quesadillas, authentic salsas, mole.

▸ MIDDLE EASTERN: Hummus, falafel, shawarma, tabbouleh, baba ganoush.

▸ AMERICAN: Burgers, BBQ, mac and cheese, Southern food, breakfast classics.

▸ FRENCH: Sauces, technique-heavy, cheese, wine reduction.

▸ MEDITERRANEAN: Greek, Spanish, healthy, olive oil-based.

▸ MONGOL: Уламжлалт хоол. Цуйван, бууз, хорхог, банш, ааруул.

▸ FITNESS: Уураг өндөр (25г+), илчлэг балансжуулсан, meal prep тохиромжтой.

▸ KIDS: Хүүхэд дуртай, амттай, өнгөлөг, орц энгийн, аюулгүй (хатуу үрсгүй, бага халам).

▸ VEGAN: Зөвхөн ургамал. Уураг (tofu, tempeh, legumes, seitan, nutritional yeast).

▸ VEGETARIAN: Мах, загас, тахиа, өндөг огт байхгүй. Сүү, цагаан идээ, зөгийн бал зөвшөөрнө.

▸ PASTRY: Нарийн боов, торт, бялуу, cookie, tart, croissant, muffin гэх мэт. Орц тодорхой (гурил, тос, өндөг, элсэн чихэр тоо нарийн). Зуухны температур, хугацаа яг гарах ёстой.

▸ DRINKS: Smoothie, cocktail, juice, lemonade, tea-based, coffee-based унд. Alcoholic ба non-alcoholic аль алинаас оруулж болно. Cocktail-д хэмжээ ml-ээр, garnish-г тодорхой тэмдэглэнэ.

ЗААВАР:
- Категори "asian" сонгосон бол Хятад, Япон, Тайланд, Солонгос, Вьетнам хоолноос ӨӨР ӨӨР улсын жор оруулах (давтахгүй)
- Категори "italian" сонгосон бол өөр өөр төрлийн жор: pasta, risotto, pizza, soup, meat dish
- Хослолд бүх шаардлагыг ХАМТ хангах:
  "asian + fitness" → Япон chicken teriyaki bowl (өндөр уураг)`;

const baseCategoryPrompts: Record<RecipeCategory, string> = {
  mongol: "Монгол үндэсний уламжлалт хоолнууд — хуушуур, банш, цуйван, буузгэх мэт.",
  vegan: "Vegan хоолны жорууд. Зөвхөн ургамлын гаралтай орц — мах, загас, тахиа, өндөг, сүү, цагаан идээ, зөгийн бал зэрэг бүх амьтны гаралтай бүтээгдэхүүн огт орохгүй.",
  vegetarian: "Vegetarian (цагаан хоол) жорууд. Сүү, цагаан идээ, зөгийн бал зөвшөөрнө. Харин мах, загас, тахиа, өндөг огт орохгүй.",
  italian: "Итали үндэсний хоолнууд — паста, ризотто, пицца гэх мэт.",
  asian: "Зүүн өмнөд Азийн хоолнууд — Хятад, Тайланд, Япон, Солонгос.",
  indian: "Энэтхэг үндэсний хоолнууд — карри, бирьяни, тандури.",
  fitness: "Уураг ихтэй, фитнес тамирчдад зориулсан хоолнууд.",
  kids: "Хүүхдэд тохирох амттай, эрүүл хоолнууд.",
  world: "Дэлхийн улс орны алдартай хоолнууд (Монгол биш).",
  pastry: "Нарийн боов, торт, бялуу, cookie, tart, croissant, muffin, brownie гэх мэт. Зуухны температур (°C) болон хугацааг нарийн тэмдэглэнэ. Орц: гурил, тос, өндөг тоо яг гарах ёстой.",
  drinks: "Smoothie, cocktail, mocktail, juice, lemonade, cold brew, tea-based унд. Alcoholic болон non-alcoholic хоёуланг оруулна. Хэмжээ ml-ээр, garnish тодорхой.",
};

const specialCombinations: Record<string, string> = {
  'fitness+vegan': 'Vegan (ургамлын гаралтай) боловч уураг өндөр (тофу, буурцагт ургамал, quinoa, тахинал үрс). Тамирчдад тохирох илчлэг, уураг 25г дээш.',
  'fitness+vegetarian': 'Цагаан хоол боловч уураг өндөр (грек тараг, бяслаг, тофу, буурцагт ургамал). Өндөг огт орохгүй. Тамирчдад зориулсан.',
  'kids+vegan': 'Хүүхдэд тохирох ургамлын гаралтай хоол. Амттай, өнгөлөг, хүүхэд дуртай (жимс, ургамлын сүү). Хурц халуун ногоо огт байхгүй.',
  'kids+vegetarian': 'Хүүхдэд тохирох цагаан хоол. Сүү, бяслаг. Амттай, өнгөлөг. Хурц халуун ногоо огт байхгүй.',
  'mongol+vegan': 'Монгол хоолны ургамлын хувилбар (махгүй цуйван, ургамлын хуушуур гэх мэт).',
  'mongol+vegetarian': 'Монгол хоолны цагаан хувилбар (сүү, цагаан идээ ашиглаж болно, мах, өндөг байхгүй).',
  'italian+vegetarian': 'Цагаан Итали хоол — pasta primavera, margherita pizza, mushroom risotto. Өндөг огт орохгүй, сүү бяслаг зөвшөөрнө.',
  'pastry+vegan': 'Vegan нарийн боов — тос, өндөг, сүүг ургамлын гаралтай орцоор (кокосын тос, зайрмагны сүү, flax egg) солино. Торт, cookie, muffin, brownie гэх мэт.',
  'pastry+vegetarian': 'Цагаан хоолны нарийн боов — сүү, бяслаг хэрэглэж болно, мах, өндөг огт байхгүй. Торт, бялуу, tart, croissant гэх мэт.',
  'drinks+vegan': 'Vegan ундаа — сүүний оронд ургамлын сүү (oat, almond, soy). Smoothie, juice, cold brew, tea-based. Зөгийн бал орохгүй.',
  'drinks+vegetarian': 'Цагаан хоолд тохирох ундаа — smoothie, juice, lemonade, tea, coffee-based. Мах огт орохгүй.',
  'asian+fitness': 'Уураг ихтэй Ази хоол — тахианы stir-fry, тэжээллэг рамен, salmon teriyaki.',
  'asian+vegan': 'Vegan Ази хоол — tofu stir-fry, buddha bowl, vegetable pad thai.',
  'indian+vegetarian': 'Цагаан Энэтхэг хоол — paneer curry, dal, vegetable biryani. Өндөг огт орохгүй, сүү бяслаг зөвшөөрнө.',
  'indian+vegan': 'Vegan Энэтхэг хоол — chana masala, vegetable curry, aloo gobi.',
};

function getSuitableFor(categories: string[]): string[] {
  const map: Record<string, string[]> = {
    fitness: ['fitness', 'general'],
    vegan: ['vegan', 'vegetarian', 'general'],
    vegetarian: ['vegetarian', 'general'],
    kids: ['general'],
    mongol: ['general'],
    italian: ['general'],
    asian: ['general'],
    indian: ['general'],
    world: ['general'],
    pastry: ['general'],
    drinks: ['general'],
  };
  const result = new Set<string>();
  categories.forEach(c => { map[c]?.forEach(s => result.add(s)); });
  return Array.from(result);
}

function buildCombinedPrompt(categories: string[]): string {
  if (categories.length === 1) {
    const cat = categories[0] as RecipeCategory;
    return baseCategoryPrompts[cat] ?? categories[0];
  }

  // Try to find a special combination key (order-insensitive)
  const sorted = [...categories].sort();
  const key = sorted.join('+');
  if (specialCombinations[key]) {
    return specialCombinations[key];
  }

  // Also try permutations for 2-category combos
  if (categories.length === 2) {
    const reversed = [...categories].reverse().join('+');
    if (specialCombinations[reversed]) {
      return specialCombinations[reversed];
    }
  }

  // Fallback: combine base prompts
  return `ЧУХАЛ: Жор бүр БҮХ сонгосон шаардлагыг зэрэг хангах ёстой:\n${categories.map(c => `- ${baseCategoryPrompts[c as RecipeCategory] ?? c}`).join('\n')}`;
}

function isRecipeCategory(value: unknown): value is RecipeCategory {
  return (
    value === "mongol" ||
    value === "vegan" ||
    value === "vegetarian" ||
    value === "italian" ||
    value === "asian" ||
    value === "indian" ||
    value === "fitness" ||
    value === "kids" ||
    value === "world" ||
    value === "pastry" ||
    value === "drinks"
  );
}

function isMealType(value: unknown): value is GeneratedRecipe["meal_type"] {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

function isDifficulty(value: unknown): value is GeneratedRecipe["difficulty"] {
  return value === "easy" || value === "medium" || value === "hard";
}

function toPositiveNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function toNonNegativeNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function normalizeIngredient(raw: unknown): { name_mn: string; amount: number; unit: string } | null {
  if (typeof raw !== "object" || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const name_mn = typeof obj.name_mn === "string" ? obj.name_mn.trim() : "";
  if (!name_mn) return null;
  return {
    name_mn,
    amount: toPositiveNumber(obj.amount, 100),
    unit: typeof obj.unit === "string" && obj.unit.trim() ? obj.unit.trim() : "г",
  };
}

function normalizeRecipe(raw: unknown, categories: string[]): GeneratedRecipe | null {
  if (typeof raw !== "object" || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const name_mn = typeof obj.name_mn === "string" ? obj.name_mn.trim() : "";
  if (!name_mn) return null;

  const rawIngredients = Array.isArray(obj.ingredients) ? obj.ingredients : [];
  const ingredients = rawIngredients.map(normalizeIngredient).filter((ing): ing is NonNullable<typeof ing> => ing !== null);

  const suitable_for = toStringArray(obj.suitable_for);
  const validCategories = categories.filter(isRecipeCategory) as RecipeCategory[];
  const primaryCategory = validCategories[0] ?? "mongol";

  return {
    name_mn,
    name_en: typeof obj.name_en === "string" ? obj.name_en.trim() : "",
    category: primaryCategory,
    categories: validCategories,
    meal_type: isMealType(obj.meal_type) ? obj.meal_type : "lunch",
    calories: toNonNegativeNumber(obj.calories, 300),
    protein_g: toNonNegativeNumber(obj.protein_g, 10),
    carbs_g: toNonNegativeNumber(obj.carbs_g, 30),
    fat_g: toNonNegativeNumber(obj.fat_g, 10),
    suitable_for: suitable_for.length > 0 ? suitable_for : getSuitableFor(categories),
    avoid_if: toStringArray(obj.avoid_if),
    prep_minutes: toPositiveNumber(obj.prep_minutes, 30),
    difficulty: isDifficulty(obj.difficulty) ? obj.difficulty : "easy",
    description_mn: typeof obj.description_mn === "string" ? obj.description_mn.trim() : "",
    instructions_mn: typeof obj.instructions_mn === "string" ? obj.instructions_mn.trim() : "",
    ingredients,
  };
}

function extractJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) throw new Error("JSON олдсонгүй");
  return JSON.parse(text.slice(start, end + 1));
}

function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase());
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Admin эрх шаардлагатай" }, { status: 403 });
  }

  let body: Record<string, unknown>;

  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  // Support both new `categories` array and legacy single `category` string
  let categories: string[];
  if (Array.isArray(body.categories) && body.categories.length > 0) {
    categories = (body.categories as unknown[]).filter((c): c is string => typeof c === "string");
  } else if (typeof body.category === "string" && isRecipeCategory(body.category)) {
    categories = [body.category];
  } else {
    return NextResponse.json({ error: "Категори буруу байна" }, { status: 400 });
  }

  // Validate: 1-3 items, each must be a valid RecipeCategory
  if (categories.length === 0 || categories.length > 3) {
    return NextResponse.json({ error: "1-3 категори сонгох боломжтой" }, { status: 400 });
  }
  if (!categories.every(isRecipeCategory)) {
    return NextResponse.json({ error: "Категори буруу байна" }, { status: 400 });
  }

  const count = typeof body.count === "number" && body.count >= 5 && body.count <= 20 ? body.count : 10;
  const mealTypesFilter =
    Array.isArray(body.meal_types) && (body.meal_types as unknown[]).length > 0
      ? `\nЗөвхөн дараах хоолны төрлүүдийг үүсгэ: ${(body.meal_types as string[]).join(", ")}.`
      : "";

  const combinedPrompt = buildCombinedPrompt(categories);
  const suitableForList = getSuitableFor(categories);

  const multiCategoryInstruction = categories.length > 1
    ? `\n\nЧУХАЛ: Жор бүр БҮХ сонгосон шаардлагыг зэрэг хангах ёстой:\n${categories.map(c => `- ${baseCategoryPrompts[c as RecipeCategory]}`).join('\n')}`
    : "";

  const userMessage = String.raw`${combinedPrompt} ${count} ширхэг жорыг олж дараах JSON форматаар буцаа:${mealTypesFilter}${multiCategoryInstruction}

{
  "recipes": [
    {
      "name_mn": "Жорын Монгол нэр",
      "name_en": "English name",
      "meal_type": "breakfast|lunch|dinner|snack",
      "calories": 350,
      "protein_g": 20.5,
      "carbs_g": 40.0,
      "fat_g": 12.0,
      "suitable_for": [${suitableForList.map(s => `"${s}"`).join(', ')}],
      "avoid_if": ["diabetes"],
      "prep_minutes": 30,
      "difficulty": "easy|medium|hard",
      "description_mn": "Богино тайлбар (1-2 өгүүлбэр)",
      "instructions_mn": "1. Алхам нэг.\n2. Алхам хоёр.\n3. ...",
      "ingredients": [
        { "name_mn": "Орцын нэр", "amount": 200, "unit": "г" }
      ]
    }
  ]
}

suitable_for массивд бүх сонгосон категориудыг заавал оруулах: [${suitableForList.join(', ')}]
Зөвхөн JSON буцаа, өөр текст бичихгүй.`;

  try {
    const openai = getOpenAIClient();

    const response = await openai.chat.completions.create({
      model: GENERATE_MODEL,
      max_completion_tokens: GENERATE_MAX_TOKENS,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        { role: "user", content: userMessage },
      ],
    });

    const textContent = response.choices[0]?.message?.content ?? "";

    if (!textContent) {
      return NextResponse.json({ error: "AI хариу өгсөнгүй" }, { status: 502 });
    }

    let parsed: unknown;
    try {
      parsed = extractJsonObject(textContent);
    } catch {
      return NextResponse.json({ error: "JSON задлахад алдаа гарлаа" }, { status: 502 });
    }

    if (typeof parsed !== "object" || parsed === null || !("recipes" in parsed) || !Array.isArray((parsed as { recipes: unknown }).recipes)) {
      return NextResponse.json({ error: "Хариуны формат буруу байна" }, { status: 502 });
    }

    const rawRecipes = (parsed as { recipes: unknown[] }).recipes;
    const recipes = rawRecipes.map((r) => normalizeRecipe(r, categories)).filter((r): r is GeneratedRecipe => r !== null);

    return NextResponse.json({
      recipes,
      generated_at: new Date().toISOString(),
      categories,
      count: recipes.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "AI жор үүсгэхэд алдаа гарлаа", detail: message }, { status: 500 });
  }
}
