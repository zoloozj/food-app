export const RECIPE_CATEGORIES = [
  { id: 'mongol', label: 'Монгол', emoji: '🥩' },
  { id: 'vegan', label: 'Vegan', emoji: '🥕' },
  { id: 'vegetarian', label: 'Цагаан хоол', emoji: '🥗' },
  { id: 'italian', label: 'Итали', emoji: '🍝' },
  { id: 'asian', label: 'Ази', emoji: '🍜' },
  { id: 'indian', label: 'Энэтхэг', emoji: '🥘' },
  { id: 'fitness', label: 'Фитнес', emoji: '💪' },
  { id: 'kids', label: 'Хүүхдийн', emoji: '👶' },
  { id: 'world', label: 'Дэлхийн', emoji: '🌍' },
  { id: 'pastry', label: 'Нарийн боов', emoji: '🧁' },
  { id: 'drinks', label: 'Уух зүйлс', emoji: '🥤' },
] as const

export type CategoryId = (typeof RECIPE_CATEGORIES)[number]['id']

export const INCOMPATIBLE_PAIRS: [string, string][] = [
  ['vegan', 'vegetarian'], // vegan нь vegetarian-ыг агуулна
]