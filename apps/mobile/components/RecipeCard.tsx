import { Image, Pressable, StyleSheet, Text, View } from 'react-native'

import type { Recipe } from '../lib/types'

type RecipeCardProps = {
  recipe: Recipe
  onPress: () => void
}

function difficultyLabel(difficulty: Recipe['difficulty']) {
  const labels = {
    easy: 'Хялбар',
    medium: 'Дунд',
    hard: 'Хэцүү',
  } satisfies Record<Recipe['difficulty'], string>

  return labels[difficulty]
}

export function RecipeCard({ recipe, onPress }: RecipeCardProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {recipe.image_url ? (
        <Image source={{ uri: recipe.image_url }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>🍲</Text>
        </View>
      )}
      <View style={styles.content}>
        <Text numberOfLines={2} style={styles.name}>
          {recipe.name_mn}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.calorieBadge}>{recipe.calories} ккал</Text>
          <Text style={styles.metaText}>{recipe.prep_minutes} мин</Text>
          <Text style={styles.metaText}>{difficultyLabel(recipe.difficulty)}</Text>
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    width: 200,
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  pressed: {
    opacity: 0.84,
  },
  image: {
    height: 118,
    width: '100%',
    backgroundColor: '#F3F4F6',
  },
  placeholder: {
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  placeholderText: {
    fontSize: 38,
  },
  content: {
    padding: 14,
  },
  name: {
    minHeight: 42,
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  metaRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calorieBadge: {
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  metaText: {
    fontSize: 11,
    color: '#6B7280',
  },
})
