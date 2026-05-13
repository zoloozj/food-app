import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useLocalSearchParams } from 'expo-router'
import { useGoBack } from '@/hooks/useGoBack'
import { useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Share as RNShare,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { BookmarkButton } from '@/components/BookmarkButton'
import { RecipeCardCompact } from '@/components/RecipeCardCompact'
import { RecipeTimer } from '@/components/RecipeTimer'
import { Badge } from '@/components/ui/Badge'
import { MacroBar } from '@/components/ui/MacroBar'
import api from '@/lib/api'
import { Theme } from '@/lib/theme'
import type { Recipe, RecipeDetail, RecipeIngredient, RecipeStep } from '@/lib/types'

type RelatedResponse = { data: Recipe[] }

const SUITABLE_LABELS: Record<string, string> = {
  general: 'Ерөнхий',
  diabetes: 'Чихрийн шижин',
  weight_loss: 'Жин хасах',
  fitness: 'Фитнес',
  hypertension: 'Цусны даралт',
  anemia: 'Цус багадалт',
  vegan: 'Vegan',
  vegetarian: 'Цагаан хоол',
  kids: 'Хүүхдийн',
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Хялбар',
  medium: 'Дунд',
  hard: 'Хэцүү',
}

const MEAL_EMOJI: Record<string, string> = {
  breakfast: '🥐',
  lunch: '🍽️',
  dinner: '🌙',
  snack: '🥨',
}

function extractDurationMinutes(text: string): number | null {
  const match = text.match(/(\d+)\s*(?:мин|минут)/i)
  if (!match) return null
  const value = Number.parseInt(match[1] ?? '', 10)
  return Number.isFinite(value) && value > 0 ? value : null
}

function buildSteps(recipe: RecipeDetail): RecipeStep[] {
  if (recipe.steps.length > 0) {
    return [...recipe.steps].sort((a, b) => a.step_number - b.step_number)
  }
  const text = recipe.instructions_mn?.trim()
  if (!text) return []
  return text
    .split(/\n+|(?=\d+\.\s)/)
    .map((part) => part.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean)
    .map((instruction_mn, index) => ({
      step_number: index + 1,
      instruction_mn,
      duration_minutes: extractDurationMinutes(instruction_mn),
    }))
}

function formatAmount(amount: number, multiplier: number): string {
  const value = amount * multiplier
  if (value % 1 === 0) return value.toString()
  return value.toFixed(1)
}

function InfoItem({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Ionicons name={icon as never} size={18} color={Theme.colors.primary} />
      <Text style={{
        fontSize: Theme.font.base,
        fontFamily: Theme.font.familyMedium,
        color: Theme.colors.text,
        marginTop: 4,
      }}>
        {value}
      </Text>
      <Text style={{ fontSize: Theme.font.xs, color: Theme.colors.textMuted, marginTop: 2 }}>
        {label}
      </Text>
    </View>
  )
}

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const goBack = useGoBack()
  const [portion, setPortion] = useState(1)
  const [checkedIngredients, setCheckedIngredients] = useState<Set<string>>(new Set())
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null)

  const { data: recipe, isLoading, isError, refetch } = useQuery({
    queryKey: ['recipe-detail', id],
    queryFn: async () => {
      const res = await api.get<RecipeDetail>(`/api/recipes/${id}`)
      return res.data
    },
    enabled: !!id,
  })

  const { data: related } = useQuery({
    queryKey: ['recipe-related', id],
    queryFn: async () => {
      const res = await api.get<RelatedResponse>(`/api/recipes/${id}/related`)
      return res.data.data ?? []
    },
    enabled: !!id,
  })

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.bg }}>
        <ActivityIndicator color={Theme.colors.primary} />
      </View>
    )
  }

  if (isError || !recipe) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.bg, padding: 28 }}>
        <Text style={{ fontSize: 52 }}>🤔</Text>
        <Text style={{ fontSize: 20, fontFamily: Theme.font.familyMedium, color: Theme.colors.text, marginTop: 12, marginBottom: 16 }}>
          Жор олдсонгүй
        </Text>
        <Pressable
          onPress={() => void refetch()}
          accessibilityLabel="Дахин оролдох"
          accessibilityRole="button"
          style={{ borderRadius: Theme.radius.md, backgroundColor: Theme.colors.primary, paddingHorizontal: 18, paddingVertical: 12 }}
        >
          <Text style={{ fontSize: 14, fontFamily: Theme.font.familyMedium, color: '#fff' }}>Дахин оролдох</Text>
        </Pressable>
      </View>
    )
  }

  const steps = buildSteps(recipe)
  const tags = recipe.suitable_for
  const avoidIf = recipe.avoid_if
  const allergens = recipe.ingredients.filter((i) => i.is_allergen).map((i) => i.ingredient_name)

  const handleShare = async () => {
    await RNShare.share({
      message: `${recipe.name_mn} — ${recipe.calories} ккал, ${recipe.prep_minutes} мин`,
    })
  }

  const toggleIngredient = (key: string) => {
    setCheckedIngredients((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>

        {/* HERO IMAGE */}
        <View style={{ height: 320, position: 'relative' }}>
          {recipe.image_url ? (
            <Image
              source={{ uri: recipe.image_url }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              accessibilityLabel={`${recipe.name_mn} хоолны зураг`}
            />
          ) : (
            <View style={{
              flex: 1,
              backgroundColor: Theme.colors.surfaceMuted,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Text style={{ fontSize: 80 }}>{MEAL_EMOJI[recipe.meal_type] ?? '🍽️'}</Text>
            </View>
          )}

          <LinearGradient
            colors={['rgba(0,0,0,0.45)', 'transparent']}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 100 }}
          />

          <SafeAreaView
            edges={['top']}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: Theme.space.lg }}
          >
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: Theme.space.sm,
            }}>
              <Pressable
                onPress={() => goBack()}
                accessibilityLabel="Буцах"
                accessibilityRole="button"
                style={{
                  width: 40, height: 40, borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  justifyContent: 'center', alignItems: 'center',
                }}
              >
                <Ionicons name="chevron-back" size={22} color={Theme.colors.text} />
              </Pressable>
              <View style={{ flexDirection: 'row', gap: Theme.space.sm }}>
                <View style={{
                  width: 40, height: 40, borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  justifyContent: 'center', alignItems: 'center',
                }}>
                  <BookmarkButton recipeId={recipe.id} size="md" />
                </View>
                <Pressable
                  onPress={handleShare}
                  accessibilityLabel="Жор хуваалцах"
                  accessibilityRole="button"
                  style={{
                    width: 40, height: 40, borderRadius: 20,
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    justifyContent: 'center', alignItems: 'center',
                  }}
                >
                  <Ionicons name="share-outline" size={20} color={Theme.colors.text} />
                </Pressable>
              </View>
            </View>
          </SafeAreaView>

          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.72)']}
            style={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              padding: Theme.space.xl, paddingTop: 60,
            }}
          >
            <Text style={{
              color: '#fff', fontSize: Theme.font.xxl,
              fontFamily: Theme.font.familyMedium,
              marginBottom: 4, letterSpacing: -0.5,
            }}>
              {recipe.name_mn}
            </Text>
            {recipe.name_en && (
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: Theme.font.sm }}>
                {recipe.name_en}
              </Text>
            )}
          </LinearGradient>
        </View>

        {/* DESCRIPTION */}
        {recipe.description_mn && (
          <View style={{ paddingHorizontal: Theme.space.xl, paddingVertical: Theme.space.lg }}>
            <Text style={{ fontSize: Theme.font.base, color: Theme.colors.textSecondary, lineHeight: 24 }}>
              {recipe.description_mn}
            </Text>
          </View>
        )}

        {/* QUICK INFO */}
        <View style={{
          flexDirection: 'row',
          marginHorizontal: Theme.space.xl,
          marginBottom: Theme.space.lg,
          backgroundColor: Theme.colors.surface,
          borderRadius: Theme.radius.lg,
          borderWidth: 0.5,
          borderColor: Theme.colors.borderLight,
          padding: Theme.space.lg,
        }}>
          <InfoItem icon="time-outline" value={`${recipe.prep_minutes} мин`} label="Бэлтгэх" />
          <View style={{ width: 0.5, backgroundColor: Theme.colors.borderLight }} />
          <InfoItem icon="flame-outline" value={`${recipe.calories}`} label="ккал" />
          <View style={{ width: 0.5, backgroundColor: Theme.colors.borderLight }} />
          <InfoItem icon="restaurant-outline" value={DIFFICULTY_LABELS[recipe.difficulty] ?? recipe.difficulty} label="Хүндрэл" />
        </View>

        {/* PORTION CONTROL */}
        <View style={{
          marginHorizontal: Theme.space.xl,
          marginBottom: Theme.space.lg,
          backgroundColor: Theme.colors.primaryLight,
          borderRadius: Theme.radius.lg,
          padding: Theme.space.lg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <View>
            <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.primaryText, opacity: 0.7 }}>
              Хэдэн хүний хэмжээ
            </Text>
            <Text style={{
              fontSize: Theme.font.lg, fontFamily: Theme.font.familyMedium,
              color: Theme.colors.primaryText, marginTop: 2,
            }}>
              {portion} хүн
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: Theme.space.sm }}>
            <Pressable
              onPress={() => setPortion((p) => Math.max(1, p - 1))}
              disabled={portion <= 1}
              accessibilityLabel="Хэмжээ хасах"
              accessibilityRole="button"
              accessibilityState={{ disabled: portion <= 1 }}
              style={{
                width: 36, height: 36, borderRadius: 18,
                backgroundColor: Theme.colors.surface,
                justifyContent: 'center', alignItems: 'center',
                opacity: portion <= 1 ? 0.4 : 1,
              }}
            >
              <Ionicons name="remove" size={20} color={Theme.colors.primaryText} />
            </Pressable>
            <Pressable
              onPress={() => setPortion((p) => Math.min(20, p + 1))}
              accessibilityLabel="Хэмжээ нэмэх"
              accessibilityRole="button"
              style={{
                width: 36, height: 36, borderRadius: 18,
                backgroundColor: Theme.colors.primary,
                justifyContent: 'center', alignItems: 'center',
              }}
            >
              <Ionicons name="add" size={20} color="#fff" />
            </Pressable>
          </View>
        </View>

        {/* NUTRITION */}
        <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.lg }}>
          <Text style={{
            fontSize: Theme.font.lg, fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text, marginBottom: Theme.space.md,
          }}>
            Тэжээллэг чанар
          </Text>
          <View style={{
            backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg,
            borderWidth: 0.5, borderColor: Theme.colors.borderLight, padding: Theme.space.lg,
          }}>
            <MacroBar
              protein={Math.round(recipe.protein_g * portion)}
              carbs={Math.round(recipe.carbs_g * portion)}
              fat={Math.round(recipe.fat_g * portion)}
              calories={Math.round(recipe.calories * portion)}
            />
          </View>
        </View>

        {/* HEALTH TAGS */}
        {(tags.length > 0 || avoidIf.length > 0 || allergens.length > 0) && (
          <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.lg }}>
            <Text style={{
              fontSize: Theme.font.lg, fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text, marginBottom: Theme.space.md,
            }}>
              Эрүүл мэнд
            </Text>
            {tags.length > 0 && (
              <View style={{ marginBottom: Theme.space.md }}>
                <Text style={{
                  fontSize: Theme.font.xs, color: Theme.colors.textMuted,
                  marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5,
                }}>
                  ✓ Тохирох
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {tags.map((tag) => (
                    <Badge key={tag} label={SUITABLE_LABELS[tag] ?? tag} variant="success" />
                  ))}
                </View>
              </View>
            )}
            {avoidIf.length > 0 && (
              <View style={{ marginBottom: allergens.length > 0 ? Theme.space.md : 0 }}>
                <Text style={{
                  fontSize: Theme.font.xs, color: Theme.colors.textMuted,
                  marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5,
                }}>
                  ⚠ Зайлсхийх
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {avoidIf.map((tag) => (
                    <Badge key={tag} label={SUITABLE_LABELS[tag] ?? tag} variant="danger" />
                  ))}
                </View>
              </View>
            )}
            {allergens.length > 0 && (
              <View style={{
                backgroundColor: '#FFF7ED', borderRadius: Theme.radius.md,
                padding: Theme.space.md, marginTop: 4,
              }}>
                <Text style={{ fontSize: 13, fontFamily: Theme.font.familyMedium, color: '#EA580C' }}>
                  Анхааруулга
                </Text>
                <Text style={{ fontSize: 13, color: Theme.colors.textSecondary, marginTop: 2 }}>
                  {allergens.join(', ')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* INGREDIENTS */}
        {recipe.ingredients.length > 0 && (
          <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.lg }}>
            <View style={{
              flexDirection: 'row', justifyContent: 'space-between',
              alignItems: 'center', marginBottom: Theme.space.md,
            }}>
              <Text style={{ fontSize: Theme.font.lg, fontFamily: Theme.font.familyMedium, color: Theme.colors.text }}>
                Орц
              </Text>
              <Text style={{ fontSize: Theme.font.xs, color: Theme.colors.textMuted }}>
                {recipe.ingredients.length} орц · {portion} хүн
              </Text>
            </View>
            <View style={{
              backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg,
              borderWidth: 0.5, borderColor: Theme.colors.borderLight, padding: Theme.space.lg,
            }}>
              {recipe.ingredients.map((ing: RecipeIngredient, idx: number) => {
                const key = ing.id ?? `${ing.ingredient_name}-${idx}`
                const checked = checkedIngredients.has(key)
                return (
                  <Pressable
                    key={key}
                    onPress={() => toggleIngredient(key)}
                    accessibilityLabel={`${ing.ingredient_name}: ${formatAmount(ing.amount, portion)} ${ing.unit}`}
                    accessibilityRole="button"
                    accessibilityHint={checked ? 'Тэмдэглэгдсэн. Болиулахын тулд дар' : 'Орцыг тэмдэглэх'}
                    accessibilityState={{ checked }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 10,
                      borderBottomWidth: idx < recipe.ingredients.length - 1 ? 0.5 : 0,
                      borderBottomColor: Theme.colors.borderLight,
                    }}
                  >
                    <View style={{
                      width: 22, height: 22, borderRadius: 6,
                      borderWidth: 1.5,
                      borderColor: checked ? Theme.colors.primary : Theme.colors.border,
                      backgroundColor: checked ? Theme.colors.primary : 'transparent',
                      justifyContent: 'center', alignItems: 'center',
                      marginRight: 12,
                    }}>
                      {checked && <Ionicons name="checkmark" size={14} color="#fff" />}
                    </View>
                    <Text style={{
                      width: 70, fontSize: Theme.font.sm,
                      fontFamily: Theme.font.familyMedium,
                      color: checked ? Theme.colors.textMuted : Theme.colors.text,
                      textDecorationLine: checked ? 'line-through' : 'none',
                    }}>
                      {formatAmount(ing.amount, portion)} {ing.unit}
                    </Text>
                    <Text style={{
                      flex: 1, fontSize: Theme.font.sm,
                      color: checked ? Theme.colors.textMuted : Theme.colors.text,
                      textDecorationLine: checked ? 'line-through' : 'none',
                    }}>
                      {ing.ingredient_name}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>
        )}

        {/* INSTRUCTIONS */}
        {steps.length > 0 && (
          <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.lg }}>
            <Text style={{
              fontSize: Theme.font.lg, fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text, marginBottom: Theme.space.md,
            }}>
              Хийх арга
            </Text>
            <View style={{
              backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg,
              borderWidth: 0.5, borderColor: Theme.colors.borderLight,
              padding: Theme.space.lg, gap: Theme.space.md,
            }}>
              {steps.map((step) => (
                <View key={step.step_number} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{
                    width: 26, height: 26, borderRadius: 13,
                    backgroundColor: Theme.colors.primary,
                    justifyContent: 'center', alignItems: 'center',
                    flexShrink: 0, marginTop: 1,
                  }}>
                    <Text style={{ color: '#fff', fontSize: 12, fontFamily: Theme.font.familyMedium }}>
                      {step.step_number}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <Text style={{ flex: 1, fontSize: Theme.font.base, color: Theme.colors.text, lineHeight: 24 }}>
                      {step.instruction_mn}
                    </Text>
                    {step.duration_minutes && (
                      <Pressable
                        onPress={() => setTimerMinutes(step.duration_minutes)}
                        accessibilityLabel={`Таймер тавих: ${step.duration_minutes} минут`}
                        accessibilityRole="button"
                        style={({ pressed }) => ({
                          height: 36, alignSelf: 'flex-start',
                          flexDirection: 'row', alignItems: 'center', gap: 6,
                          borderRadius: Theme.radius.md,
                          backgroundColor: Theme.colors.accentLight,
                          paddingHorizontal: 12,
                          opacity: pressed ? 0.8 : 1,
                        })}
                      >
                        <Ionicons name="timer-outline" size={16} color={Theme.colors.accent} />
                        <Text style={{ fontSize: 13, fontFamily: Theme.font.familyMedium, color: Theme.colors.accent }}>
                          Таймер тавих
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* RELATED RECIPES */}
        {related && related.length > 0 && (
          <View style={{ marginBottom: Theme.space.lg }}>
            <Text style={{
              fontSize: Theme.font.lg, fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
              paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.md,
            }}>
              Ижил төстэй жорууд
            </Text>
            <FlatList
              horizontal
              data={related}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: Theme.space.xl, gap: Theme.space.md }}
              renderItem={({ item }) => <RecipeCardCompact recipe={item} width={150} />}
            />
          </View>
        )}
      </ScrollView>

      {timerMinutes ? (
        <RecipeTimer minutes={timerMinutes} onClose={() => setTimerMinutes(null)} visible />
      ) : null}
    </View>
  )
}
