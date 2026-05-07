import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { Theme } from '@/lib/theme'
import type { Recipe } from '@/lib/types'

interface Props {
  recipe: Recipe
  width?: number
}

const MEAL_EMOJI: Record<string, string> = {
  breakfast: '🥐',
  lunch: '🍽️',
  dinner: '🌙',
  snack: '🥨',
}

export function RecipeCardCompact({ recipe, width = 160 }: Props) {
  const router = useRouter()

  return (
    <Pressable
      onPress={() => router.push(`/recipe/${recipe.id}`)}
      style={({ pressed }) => ({
        width,
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.lg,
        borderWidth: 0.5,
        borderColor: Theme.colors.borderLight,
        overflow: 'hidden',
        opacity: pressed ? 0.95 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View style={{
        height: 100,
        backgroundColor: Theme.colors.surfaceMuted,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        {recipe.image_url ? (
          <Image
            source={{ uri: recipe.image_url }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <Text style={{ fontSize: 32 }}>
            {MEAL_EMOJI[recipe.meal_type] ?? '🍽️'}
          </Text>
        )}
      </View>

      <View style={{ padding: Theme.space.md }}>
        <Text
          numberOfLines={1}
          style={{
            fontSize: Theme.font.sm,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginBottom: 4,
          }}
        >
          {recipe.name_mn}
        </Text>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}>
          <Text style={{
            fontSize: Theme.font.xs,
            color: Theme.colors.textMuted,
          }}>
            {recipe.calories} ккал
          </Text>
          <Text style={{ color: Theme.colors.textMuted, fontSize: 10 }}>•</Text>
          <Text style={{
            fontSize: Theme.font.xs,
            color: Theme.colors.textMuted,
          }}>
            {recipe.prep_minutes} мин
          </Text>
        </View>
      </View>
    </Pressable>
  )
}
