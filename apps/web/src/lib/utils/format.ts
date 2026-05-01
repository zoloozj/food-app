export function formatCalories(kcal: number): string {
  return `${kcal} ккал`;
}

export function formatPrepTime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} мин`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (remainingMinutes === 0) {
    return `${hours} цаг`;
  }

  return `${hours} цаг ${remainingMinutes} мин`;
}

export function formatMealType(type: "breakfast" | "lunch" | "dinner" | "snack"): string {
  const labels = {
    breakfast: "Өглөөний хоол",
    lunch: "Өдрийн хоол",
    dinner: "Оройн хоол",
    snack: "Зууш",
  } satisfies Record<typeof type, string>;

  return labels[type];
}

export function formatGoal(goal: "lose_weight" | "gain_weight" | "maintain" | "fitness"): string {
  const labels = {
    lose_weight: "Жин хасах",
    gain_weight: "Жин нэмэх",
    maintain: "Жин хадгалах",
    fitness: "Фитнес",
  } satisfies Record<typeof goal, string>;

  return labels[goal];
}

export function formatDifficulty(level: "easy" | "medium" | "hard"): string {
  const labels = {
    easy: "Хялбар",
    medium: "Дунд",
    hard: "Хэцүү",
  } satisfies Record<typeof level, string>;

  return labels[level];
}
