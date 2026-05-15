/**
 * Latin → Mongolian Cyrillic transliteration for the search pipeline.
 *
 * Strategy (layered):
 *   1. Full-word dictionary — exact matches for common food names and terms
 *   2. Phonetic digraph + char rules — applied word-by-word for unknown words
 *
 * Only activates when the query is entirely Latin (no Cyrillic detected).
 */

// ── 1. Full-word dictionary ────────────────────────────────────────────────

const WORD_MAP: Record<string, string> = {
  // Traditional Mongolian dishes
  buuz: "бууз",
  bansh: "банш",
  khuushuur: "хуушуур",
  huushuur: "хуушуур",
  khushuur: "хуушуур",
  tsuivan: "цуйван",
  talkh: "талх",
  mantuu: "мантуу",
  boortsog: "боорцог",
  borts: "борц",
  lavsh: "лавш",
  tiim: "тиим",
  tuhum: "тухум",
  tsagaan: "цагаан",
  tsagaanidee: "цагаан идээ",

  // Soups & stews
  shol: "шөл",
  guriltai: "гурилтай",
  "guriltai shol": "гурилтай шөл",
  tsuutai: "цуутай",
  mahтай: "махтай",
  mahтai: "махтай",

  // Ingredients & basics
  mah: "мах",
  budaa: "будаа",
  budaatai: "будаатай",
  guriltai2: "гурилтай",
  tos: "тос",
  suutei: "сүүтэй",
  suutei2: "сүүтэй",
  nogoo: "ногоо",
  undaa: "ундаа",
  us: "ус",
  daalgavar: "даалгавар",
  uurag: "уураг",
  proteiin: "протейн",

  // Drinks & dairy
  airag: "айраг",
  tarag: "тараг",
  tsai: "цай",
  suutetsai: "сүүтэй цай",
  aaruul: "ааруул",
  urum: "өрөм",
  byaslag: "бяслаг",
  eezgii: "ээзгий",

  // Pastry & sweets
  boortsog2: "боорцог",
  ul: "ул",
  "ul boov": "ул боов",
  boov: "боов",
  tort: "торт",
  byaluu: "бялуу",
  cookie: "жигнэмэг",

  // Meal types & times
  oglooni: "өглөөний",
  ogloonii: "өглөөний",
  odriin: "өдрийн",
  odrii: "өдрийн",
  oroin: "оройн",
  oroini: "оройн",
  zuush: "зууш",

  // Common descriptors
  hool: "хоол",
  jor: "жор",
  amttai: "амттай",
  eruel: "эрүүл",
  hurdan: "хурдан",
  hyalbar: "хялбар",
  tegshlegch: "тэжээллэг",
  tejeeleg: "тэжээллэг",
  ilchleg: "илчлэг",
  baga: "бага",
  ich: "их",
  khundii: "хүнд",

  // Categories
  vegan: "веган",
  vegetarian: "цагаан хоол",
  fitness: "фитнес",
  mongol: "монгол",
  italian: "итали",
  asian: "ази",
  indian: "энэтхэг",
  kids: "хүүхэд",

  // Health
  diabetiin: "чихрийн шижин",
  diet: "диет",
};

// ── Public API ─────────────────────────────────────────────────────────────

export function isLatinText(text: string): boolean {
  const latin = (text.match(/[a-zA-Z]/g) ?? []).length;
  const cyrillic = (text.match(/[Ѐ-ӿ]/g) ?? []).length;
  return latin > 0 && cyrillic === 0;
}

/**
 * Transliterate a Latin query to Mongolian Cyrillic.
 * Returns null if:
 *   - text is not Latin (already Cyrillic or mixed), OR
 *   - no word in the query is found in the dictionary (e.g. real English words
 *     like "Lemonade", "Pasta" are left untouched so exact name_en matches work).
 *
 * Process: full-phrase dict → word-by-word dict (unknown words kept as-is).
 * Phonetic rules are intentionally NOT applied to avoid mangling real English words.
 */
export function transliterateQuery(text: string): string | null {
  if (!isLatinText(text)) return null;

  const lower = text.trim().toLowerCase();

  // Full-phrase match
  if (WORD_MAP[lower]) return WORD_MAP[lower];

  // Word-by-word: only replace words found in the dictionary
  const words = lower.split(/\s+/);
  const converted = words.map((word) => WORD_MAP[word] ?? word);

  // Only signal a transliteration if at least one word was actually converted,
  // otherwise return null so the original query is used unchanged.
  const anyConverted = words.some((word) => WORD_MAP[word] !== undefined);
  if (!anyConverted) return null;

  return converted.join(" ");
}
