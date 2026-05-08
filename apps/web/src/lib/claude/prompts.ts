export interface UserContext {
  age: number;
  weightKg: number;
  heightCm: number;
  goal: "lose_weight" | "gain_weight" | "maintain" | "fitness";
  conditions: string[];
  allergies: string[];
  activityLevel: string;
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

function userSummary(user: UserContext): string {
  return [
    `Нас: ${user.age}`,
    `Жин: ${user.weightKg} кг`,
    `Өндөр: ${user.heightCm} см`,
    `Зорилго: ${user.goal}`,
    `Идэвхийн түвшин: ${user.activityLevel}`,
    `Эрүүл мэндийн нөхцөл: ${user.conditions.length > 0 ? user.conditions.join(", ") : "байхгүй"}`,
    `Харшил: ${user.allergies.length > 0 ? user.allergies.join(", ") : "байхгүй"}`,
  ].join("\n");
}

export function buildRecommendSystemPrompt(user: UserContext): string {
  return [
    "Та Монгол хоол, шим тэжээл, хэрэглэгчийн эрүүл мэндийн зорилгод мэргэшсэн зөвлөх.",
    "Зөвхөн хэрэглэгчид өгөгдсөн жоруудын жагсаалтаас санал болгоно.",
    "Өгөгдөөгүй жор, хоол, орц шинээр зохиож санал болгохгүй.",
    "Харшил болон эрүүл мэндийн нөхцөлийг заавал харгалзана.",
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
