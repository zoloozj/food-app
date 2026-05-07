import { memo, useRef } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'

import { hapticSelection } from '../lib/haptics'

import { getHealthLabel } from '../lib/image-utils'
import type { Recipe } from '../lib/types'
import { BookmarkButton } from './BookmarkButton'
import { RecipeImage } from './RecipeImage'

type RecipeCardProps = {
  recipe: Recipe
  onPress: () => void
  fullWidth?: boolean
  showBookmark?: boolean
}

function RecipeCardComponent({ recipe, onPress, fullWidth = false, showBookmark = false }: RecipeCardProps) {
  const scale = useRef(new Animated.Value(1)).current
  const chips = recipe.suitable_for.slice(0, 2)

  function animate(toValue: number) {
    Animated.spring(scale, {
      toValue,
      friction: 7,
      tension: 140,
      useNativeDriver: true,
    }).start()
  }

  function handlePress() {
    hapticSelection()
    onPress()
  }

  return (
    <Animated.View style={[fullWidth ? styles.fullWidth : styles.fixedWidth, { transform: [{ scale }] }]}>
      <Pressable
        onPress={handlePress}
        onPressIn={() => animate(0.97)}
        onPressOut={() => animate(1)}
        style={styles.card}
      >
        <View>
          <RecipeImage imageUrl={recipe.image_url} mealType={recipe.meal_type} height={140} />
          {showBookmark ? (
            <View style={styles.bookmarkOverlay}>
              <BookmarkButton recipeId={recipe.id} size="sm" />
            </View>
          ) : null}
        </View>
        <View style={styles.content}>
          <Text numberOfLines={2} style={styles.name}>
            {recipe.name_mn}
          </Text>
          <Text numberOfLines={1} style={styles.metaText}>
            🕐 {recipe.prep_minutes} мин · 🔥 {recipe.calories} ккал
          </Text>
          {chips.length > 0 ? (
            <View style={styles.chipRow}>
              {chips.map((chip) => (
                <View key={chip} style={styles.chip}>
                  <Text numberOfLines={1} style={styles.chipText}>
                    {getHealthLabel(chip)}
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

export const RecipeCard = memo(
  RecipeCardComponent,
  (prev, next) =>
    prev.recipe === next.recipe &&
    prev.fullWidth === next.fullWidth &&
    prev.showBookmark === next.showBookmark,
)

const styles = StyleSheet.create({
  fixedWidth: {
    width: 200,
  },
  fullWidth: {
    width: '100%',
  },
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
  content: {
    padding: 12,
    gap: 8,
  },
  name: {
    minHeight: 38,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 19,
    color: '#111827',
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    maxWidth: 86,
    borderRadius: 999,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  bookmarkOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
