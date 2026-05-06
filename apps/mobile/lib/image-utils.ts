export function getRecipePlaceholder(mealType: string): string {
  const colors: Record<string, string> = {
    breakfast: '#FFE5B4',
    lunch: '#FFD4A3',
    dinner: '#FFC299',
    snack: '#FFB088',
  }
  return colors[mealType] ?? '#F5F5F5'
}

export const PLACEHOLDER_IMAGE = require('../assets/images/recipe-placeholder.png')

export function formatAmount(amount: number, multiplier: number): string {
  const val = amount * multiplier
  if (val === 0) return '0'
  if (Math.abs(val - 0.25) < 0.01) return '1/4'
  if (Math.abs(val - 0.5) < 0.01) return 'хагас'
  if (Math.abs(val - 0.75) < 0.01) return '3/4'
  if (Number.isInteger(val)) return String(val)
  return val.toFixed(1)
}

export function getMealTypeLabel(mealType: string): string {
  const labels: Record<string, string> = {
    breakfast: 'Өглөө',
    lunch: 'Өдөр',
    dinner: 'Орой',
    snack: 'Зууш',
  }
  return labels[mealType] ?? mealType
}

export function getDifficultyLabel(difficulty: string): string {
  const labels: Record<string, string> = {
    easy: 'Хялбар',
    medium: 'Дунд',
    hard: 'Хэцүү',
  }
  return labels[difficulty] ?? difficulty
}

export function getHealthLabel(value: string): string {
  const labels: Record<string, string> = {
    diabetes: 'Чихрийн шижин',
    diabetic: 'Чихрийн шижин',
    weight_loss: 'Жин хасах',
    lose_weight: 'Жин хасах',
    fitness: 'Фитнес',
    kids: 'Хүүхэд',
    children: 'Хүүхэд',
    hypertension: 'Цусны даралт ихтэй',
    high_blood_pressure: 'Цусны даралт ихтэй',
    general: 'Ерөнхий',
  }
  return labels[value] ?? value
}
