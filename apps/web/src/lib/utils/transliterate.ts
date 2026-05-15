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

// ── 2. Phonetic rules (digraphs first, then single chars) ─────────────────

// Ordered: longest patterns first to avoid partial matches
const DIGRAPHS: [string, string][] = [
  ["kh", "х"],
  ["sh", "ш"],
  ["ch", "ч"],
  ["ts", "ц"],
  ["zh", "ж"],
  ["ng", "нг"],
  ["aa", "аа"],
  ["oo", "оо"],
  ["uu", "уу"],
  ["ee", "ий"],
  ["ii", "ий"],
  ["oe", "ө"],
  ["ue", "ү"],
  ["yo", "ё"],
];

const CHAR_MAP: Record<string, string> = {
  a: "а",
  b: "б",
  c: "к",
  d: "д",
  e: "э",
  f: "ф",
  g: "г",
  h: "х",
  i: "и",
  j: "ж",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  q: "к",
  r: "р",
  s: "с",
  t: "т",
  u: "у",
  v: "в",
  w: "в",
  x: "кс",
  y: "й",
  z: "з",
};

function phoneticWord(word: string): string {
  let result = "";
  let i = 0;
  const lower = word.toLowerCase();

  while (i < lower.length) {
    let matched = false;

    for (const [di, cy] of DIGRAPHS) {
      if (lower.startsWith(di, i)) {
        result += cy;
        i += di.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      result += CHAR_MAP[lower[i]] ?? lower[i];
      i++;
    }
  }

  return result;
}

// ── Public API ─────────────────────────────────────────────────────────────

export function isLatinText(text: string): boolean {
  const latin = (text.match(/[a-zA-Z]/g) ?? []).length;
  const cyrillic = (text.match(/[Ѐ-ӿ]/g) ?? []).length;
  return latin > 0 && cyrillic === 0;
}

/**
 * Transliterate a Latin query to Mongolian Cyrillic.
 * Returns null if the text is not Latin (already Cyrillic or mixed).
 *
 * Process: try full-phrase dict → try word-by-word dict → phonetic fallback.
 */
export function transliterateQuery(text: string): string | null {
  if (!isLatinText(text)) return null;

  const lower = text.trim().toLowerCase();

  // Full-phrase match
  if (WORD_MAP[lower]) return WORD_MAP[lower];

  // Word-by-word: dict first, phonetic fallback for unknowns
  const words = lower.split(/\s+/);
  const converted = words.map((word) => WORD_MAP[word] ?? phoneticWord(word));
  return converted.join(" ");
}
