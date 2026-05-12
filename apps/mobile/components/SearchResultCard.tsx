import { useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'

import type { SearchRecipeResult } from '../hooks/useSemanticSearch'

const MEAL_TYPE_LABELS: Record<string, string> = {
  breakfast: 'Өглөө',
  lunch: 'Өдөр',
  dinner: 'Орой',
  snack: 'Зууш',
}

const CATEGORY_LABELS: Record<string, string> = {
  mongol: 'Монгол', vegan: 'Веган', vegetarian: 'Цагаан',
  italian: 'Итали', asian: 'Ази', indian: 'Энэтхэг',
  fitness: 'Фитнес', kids: 'Хүүхэд', world: 'Дэлхий',
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Хялбар',
  medium: 'Дунд',
  hard: 'Хэцүү',
}

function SimilarityBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  const color = pct >= 90 ? '#16A34A' : pct >= 70 ? '#CA8A04' : '#9CA3AF'
  const bg = pct >= 90 ? '#DCFCE7' : pct >= 70 ? '#FEF9C3' : '#F3F4F6'
  return (
    <View style={[styles.similarityBadge, { backgroundColor: bg }]}>
      <Text style={[styles.similarityText, { color }]}>{pct}% таарна</Text>
    </View>
  )
}

type Props = {
  recipe: SearchRecipeResult
  onPress: () => void
}

export default function SearchResultCard({ recipe, onPress }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {/* Similarity badge — top right */}
      <View style={styles.badgeRow}>
        <SimilarityBadge score={recipe.similarity} />
      </View>

      <View style={styles.body}>
        {/* Thumbnail */}
        <View style={styles.thumb}>
          {recipe.image_url ? (
            <Image resizeMode="cover" source={{ uri: recipe.image_url }} style={styles.image} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imagePlaceholderIcon}>🍽</Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text numberOfLines={2} style={styles.name}>
            {recipe.name_mn}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaChip}>{MEAL_TYPE_LABELS[recipe.meal_type] ?? recipe.meal_type}</Text>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>{recipe.calories} ккал</Text>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>{recipe.prep_minutes} мин</Text>
          </View>
          {recipe.categories?.length > 0 && (
            <View style={styles.metaRow}>
              {recipe.categories.map((cat) => (
                <Text key={cat} style={styles.categoryChip}>
                  {CATEGORY_LABELS[cat] ?? cat}
                </Text>
              ))}
            </View>
          )}
          <Text style={styles.difficulty}>{DIFFICULTY_LABELS[recipe.difficulty] ?? recipe.difficulty}</Text>
        </View>
      </View>

      {/* Expandable reason */}
      {recipe.reason ? (
        <Pressable
          onPress={(e) => {
            e.stopPropagation()
            setExpanded((prev) => !prev)
          }}
          style={styles.reasonToggle}
        >
          <Text style={styles.reasonToggleText}>
            {expanded ? '▲ Хаах' : '▼ Яагаад тохирох вэ?'}
          </Text>
          {expanded && <Text style={styles.reasonText}>{recipe.reason}</Text>}
        </Pressable>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  pressed: {
    opacity: 0.88,
  },
  badgeRow: {
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  similarityBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  similarityText: {
    fontSize: 12,
    fontWeight: '800',
  },
  body: {
    flexDirection: 'row',
    gap: 14,
  },
  thumb: {
    flexShrink: 0,
  },
  image: {
    width: 72,
    height: 72,
    borderRadius: 14,
  },
  imagePlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderIcon: {
    fontSize: 28,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  metaChip: {
    borderRadius: 6,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 12,
    fontWeight: '700',
    color: '#EA580C',
  },
  categoryChip: {
    borderRadius: 6,
    backgroundColor: '#E1F5EE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 11,
    fontWeight: '600',
    color: '#0F6E56',
  },
  metaDot: {
    fontSize: 12,
    color: '#D1D5DB',
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  difficulty: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  reasonToggle: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
    gap: 6,
  },
  reasonToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F97316',
  },
  reasonText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 20,
  },
})
