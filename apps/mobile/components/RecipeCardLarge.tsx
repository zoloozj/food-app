import { useRouter } from 'expo-router'
import { memo, useRef } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'

import { hapticSelection } from '../lib/haptics'

import { getDifficultyLabel, getHealthLabel } from '../lib/image-utils'
import type { SearchRecipeResult } from '../hooks/useSemanticSearch'
import type { Recipe } from '../lib/types'
import { RecipeImage } from './RecipeImage'

type RecipeCardLargeProps = {
  recipe: (SearchRecipeResult & { similarity?: number }) | Recipe
  onPress?: () => void
  onLongPress?: () => void
}

function RecipeCardLargeComponent({ recipe, onPress, onLongPress }: RecipeCardLargeProps) {
  const router = useRouter()
  const scale = useRef(new Animated.Value(1)).current
  const similarity = 'similarity' in recipe && recipe.similarity != null
    ? Math.round(recipe.similarity * 100)
    : null
  const chips = recipe.suitable_for.slice(0, 3)

  function animate(toValue: number) {
    Animated.spring(scale, {
      toValue,
      friction: 7,
      tension: 130,
      useNativeDriver: true,
    }).start()
  }

  function handlePress() {
    hapticSelection()
    if (onPress) {
      onPress()
    } else {
      router.push(`/recipe/${recipe.id}`)
    }
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={handlePress}
        onLongPress={onLongPress}
        onPressIn={() => animate(0.985)}
        onPressOut={() => animate(1)}
        style={styles.card}
      >
        <RecipeImage imageUrl={recipe.image_url} mealType={recipe.meal_type} height={160}>
          {similarity != null ? (
            <View style={styles.similarityBadge}>
              <Text style={styles.similarityText}>{similarity}% таарна</Text>
            </View>
          ) : null}
        </RecipeImage>

        <View style={styles.content}>
          <Text numberOfLines={2} style={styles.title}>
            {recipe.name_mn}
          </Text>
          {recipe.description_mn ? (
            <Text numberOfLines={2} style={styles.description}>
              {recipe.description_mn}
            </Text>
          ) : null}
          <Text numberOfLines={1} style={styles.metaText}>
            🕐 {recipe.prep_minutes} мин · 🔥 {recipe.calories} ккал · 📊 {getDifficultyLabel(recipe.difficulty)}
          </Text>
          {chips.length > 0 ? (
            <View style={styles.tagsRow}>
              {chips.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text numberOfLines={1} style={styles.tagText}>
                    {getHealthLabel(tag)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  )
}

export const RecipeCardLarge = memo(RecipeCardLargeComponent, (prev, next) => prev.recipe === next.recipe)

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  similarityBadge: {
    position: 'absolute',
    right: 12,
    top: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  similarityText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  content: {
    padding: 16,
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 21,
    color: '#111827',
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: '#6B7280',
  },
  metaText: {
    fontSize: 13,
    color: '#4B5563',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    maxWidth: 132,
    borderRadius: 999,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#EA580C',
  },
})
