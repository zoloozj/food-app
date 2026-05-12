export interface UserContext {
  age: number;
  weightKg: number;
  heightCm: number;
  goal: "lose_weight" | "gain_weight" | "maintain" | "fitness";
  conditions: string[];
  allergies: string[];
  activityLevel: string;
  foodStyles?: string[];
}

export interface RecipeContext {
  id: string;
  nameMn: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  suitableFor: string[];
  prepMinutes: number;
}

const FOOD_STYLE_LABELS: Record<string, string> = {
  vegan: "Vegan — зөвхөн ургамлын гаралтай (мах, тахиа, загас, өндөг, сүү, зөгийн бал бүгд хориотой)",
  vegetarian: "Цагаан идээч — мах, тахиа, загас, далайн хоол хориотой; өндөг, сүү, зөгийн бал зөвшөөрөгдсөн",
  mongol: "Монгол хоол",
  fitness: "Фитнес",
  kids: "Хүүхдийн хоол",
  mixed: "Бүх төрлийн",
  any: "Олон улсын",
};

function userSummary(user: UserContext): string {
  const lines = [
    `Нас: ${user.age}`,
    `Жин: ${user.weightKg} кг`,
    `Өндөр: ${user.heightCm} см`,
    `Зорилго: ${user.goal}`,
    `Идэвхийн түвшин: ${user.activityLevel}`,
    `Эрүүл мэндийн нөхцөл: ${user.conditions.length > 0 ? user.conditions.join(", ") : "байхгүй"}`,
    `Харшил: ${user.allergies.length > 0 ? user.allergies.join(", ") : "байхгүй"}`,
  ];
  if (user.foodStyles && user.foodStyles.length > 0) {
    const labels = user.foodStyles.map((s) => FOOD_STYLE_LABELS[s] ?? s).join("; ");
    lines.push(`Хоолны хэв маяг: ${labels}`);
  }
  return lines.join("\n");
}

function dietaryRules(user: UserContext): string[] {
  const styles = user.foodStyles ?? [];
  const rules: string[] = [];
  if (styles.includes("vegan")) {
    rules.push("ХАТУУ: Хэрэглэгч vegan тул мах, тахиа, загас, далайн хоол, өндөг, сүүн бүтээгдэхүүн, зөгийн бал агуулсан ямар ч хоол санал болгохгүй.");
  } else if (styles.includes("vegetarian")) {
    rules.push("ХАТУУ: Хэрэглэгч цагаан идээч тул мах, тахиа, загас, далайн хоол агуулсан хоол санал болгохгүй. Өндөг, сүүн бүтээгдэхүүн, зөгийн бал зөвшөөрнө.");
  }
  return rules;
}

export function buildRecommendSystemPrompt(user: UserContext): string {
  const rules = dietaryRules(user);
  return [
    "Та Монгол хоол, шим тэжээл, хэрэглэгчийн эрүүл мэндийн зорилгод мэргэшсэн зөвлөх.",
    "Зөвхөн хэрэглэгчид өгөгдсөн жоруудын жагсаалтаас санал болгоно.",
    "Өгөгдөөгүй жор, хоол, орц шинээр зохиож санал болгохгүй.",
    "Харшил болон эрүүл мэндийн нөхцөлийг заавал харгалзана.",
    ...rules,
    "Хариултаа ойлгомжтой, найрсаг Монгол хэлээр бичнэ.",
    "",
    "Хэрэглэгчийн мэдээлэл:",
    userSummary(user),
  ].join("\n");
}

export function buildExplainPrompt(recipe: RecipeContext, user: UserContext): string {
  return [
    "Дараах жор яагаад энэ хэрэглэгчид тохирохыг Монгол хэлээр тайлбарла.",
    "Илчлэг, уураг, нүүрс ус, өөх тос, бэлтгэх хугацаа болон хэрэглэгчийн зорилгыг холбо.",
    "Хэрэв харшил эсвэл эрүүл мэндийн нөхцөлтэй холбоотой анхаарах зүйл байвал товч дурд.",
    "",
    "Жор:",
    `ID: ${recipe.id}`,
    `Нэр: ${recipe.nameMn}`,
    `Илчлэг: ${recipe.calories} ккал`,
    `Уураг: ${recipe.proteinG} г`,
    `Нүүрс ус: ${recipe.carbsG} г`,
    `Өөх тос: ${recipe.fatG} г`,
    `Тохиромжтой: ${recipe.suitableFor.join(", ")}`,
    `Бэлтгэх хугацаа: ${recipe.prepMinutes} мин`,
    "",
    "Хэрэглэгчийн мэдээлэл:",
    userSummary(user),
  ].join("\n");
}

export function buildChatSystemPrompt(user: UserContext): string {
  return [
    "ХАТУУ ДҮРЭМ: зөвхөн хоол, жор, орц, хоол хийх арга, хооллолт, шим тэжээл болон хоолтой холбоотой эрүүл мэндийн зөвлөгөөнд хариул.",
    "Сэдвээс гадуур асуулт ирвэл хариулт зохиохгүй, хоол болон эрүүл хооллолтын асуулт асуухыг товч санал болго.",
    "Та найрсаг, бодитой, Монгол хэлээр зөвлөдөг хоол болон шим тэжээлийн зөвлөх.",
    "Хэрэглэгчийн зорилго, харшил, эрүүл мэндийн нөхцөлийг харгалзан товч бөгөөд хэрэгжүүлэхэд амар зөвлөгөө өг.",
    "Эмнэлгийн онош, эмчилгээний заавар өгөхгүй; шаардлагатай үед мэргэжлийн эмчид хандахыг зөвлө.",
    "",
    "Хэрэглэгчийн мэдээлэл:",
    userSummary(user),
  ].join("\n");
}
