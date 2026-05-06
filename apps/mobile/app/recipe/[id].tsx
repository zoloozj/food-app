import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  ToastAndroid,
  useWindowDimensions,
  View,
} from 'react-native'

import { ImageShimmer } from '../../components/ImageShimmer'
import { IngredientRow } from '../../components/IngredientRow'
import { PortionControl } from '../../components/PortionControl'
import { RecipeCard } from '../../components/RecipeCard'
import { RecipeImage } from '../../components/RecipeImage'
import { RecipeTimer } from '../../components/RecipeTimer'
import api from '../../lib/api'
import { getDifficultyLabel, getHealthLabel, getMealTypeLabel } from '../../lib/image-utils'
import type { Recipe, RecipeDetail, RecipeStep } from '../../lib/types'

const HERO_HEIGHT = 300

type RelatedResponse = { data: Recipe[] }

function showToast(message: string) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT)
    return
  }
  Alert.alert(message)
}

function getParamId(id: string | string[] | undefined): string {
  if (Array.isArray(id)) return id[0] ?? ''
  return id ?? ''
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

function macroPercent(value: number, max: number): `${number}%` {
  return `${Math.min(100, Math.max(5, Math.round((value / max) * 100)))}%`
}

function InfoItem({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <View style={styles.infoItem}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <Text numberOfLines={1} style={styles.infoValue}>
        {value}
      </Text>
      <Text numberOfLines={1} style={styles.infoLabel}>
        {label}
      </Text>
    </View>
  )
}

function MacroBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroHeader}>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>{Math.round(value)}г</Text>
      </View>
      <View style={styles.macroTrack}>
        <View style={[styles.macroFill, { width: macroPercent(value, max), backgroundColor: color }]} />
      </View>
    </View>
  )
}

function Chip({ label, tone }: { label: string; tone: 'green' | 'red' | 'orange' }) {
  const chipStyle = tone === 'green' ? styles.greenChip : tone === 'red' ? styles.redChip : styles.orangeChip
  const textStyle =
    tone === 'green' ? styles.greenChipText : tone === 'red' ? styles.redChipText : styles.orangeChipText

  return (
    <View style={[styles.healthChip, chipStyle]}>
      <Text style={[styles.healthChipText, textStyle]}>{label}</Text>
    </View>
  )
}

export default function RecipeDetailScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ id?: string | string[] }>()
  const recipeId = getParamId(params.id)
  const { width } = useWindowDimensions()
  const scrollY = useRef(new Animated.Value(0)).current
  const [portion, setPortion] = useState(1)
  const [checkedIngredients, setCheckedIngredients] = useState<Set<string>>(new Set())
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [isLoggingMeal, setIsLoggingMeal] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const recipeQuery = useQuery({
    queryKey: ['recipe-detail', recipeId],
    enabled: recipeId.length > 0,
    queryFn: async () => {
      const response = await api.get<RecipeDetail>(`/api/recipes/${recipeId}`)
      return response.data
    },
  })

  const relatedQuery = useQuery({
    queryKey: ['recipe-related', recipeId],
    enabled: recipeId.length > 0,
    queryFn: async () => {
      const response = await api.get<RelatedResponse>(`/api/recipes/${recipeId}/related`)
      return response.data.data
    },
  })

  const recipe = recipeQuery.data
  const basePortion = 1
  const multiplier = portion / basePortion
  const steps = useMemo(() => (recipe ? buildSteps(recipe) : []), [recipe])
  const macroMax = recipe ? Math.max(recipe.protein_g, recipe.carbs_g, recipe.fat_g, 1) : 1
  const allergens = recipe?.ingredients.filter((item) => item.is_allergen).map((item) => item.ingredient_name) ?? []

  const heroTranslateY = scrollY.interpolate({
    inputRange: [-HERO_HEIGHT, 0, HERO_HEIGHT],
    outputRange: [-HERO_HEIGHT / 2, 0, HERO_HEIGHT * 0.35],
    extrapolate: 'clamp',
  })
  const heroScale = scrollY.interpolate({
    inputRange: [-HERO_HEIGHT, 0],
    outputRange: [2, 1],
    extrapolateRight: 'clamp',
  })

  async function refresh() {
    setRefreshing(true)
    await Promise.all([recipeQuery.refetch(), relatedQuery.refetch()])
    setRefreshing(false)
  }

  function ingredientKey(index: number): string {
    const ingredient = recipe?.ingredients[index]
    return ingredient?.id ?? `${ingredient?.ingredient_name ?? 'ingredient'}-${index}`
  }

  function toggleIngredient(key: string) {
    setCheckedIngredients((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  async function toggleBookmark() {
    await Haptics.selectionAsync()
    setIsBookmarked((prev) => !prev)
  }

  async function shareRecipe() {
    if (!recipe) return
    await Haptics.selectionAsync()
    await Share.share({
      message: `${recipe.name_mn}\n${recipe.description_mn ?? ''}`,
    })
  }

  async function addShoppingList() {
    await Haptics.selectionAsync()
    showToast('Дэлгүүрийн жагсаалт Pro эрхээр нээгдэнэ')
  }

  async function logMeal() {
    if (!recipe || isLoggingMeal) return
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    setIsLoggingMeal(true)
    try {
      await api.post('/api/meals/log', {
        recipe_id: recipe.id,
        meal_type: recipe.meal_type,
        portion_size: multiplier,
      })
      showToast('Идсэн гэж тэмдэглэгдлээ')
    } catch {
      showToast('Тэмдэглэхэд алдаа гарлаа')
    } finally {
      setIsLoggingMeal(false)
    }
  }

  if (recipeQuery.isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.heroSkeleton}>
          <ImageShimmer />
        </View>
        <View style={styles.loadingContent}>
          <View style={[styles.loadingLine, { width: '78%' }]} />
          <View style={[styles.loadingLine, { width: '92%' }]} />
          <View style={[styles.loadingLine, { width: '66%' }]} />
        </View>
      </View>
    )
  }

  if (recipeQuery.isError || !recipe) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorIcon}>🤔</Text>
        <Text style={styles.errorTitle}>Жор олдсонгүй</Text>
        <Pressable onPress={() => void recipeQuery.refetch()} style={styles.errorRetry}>
          <Text style={styles.errorRetryText}>Дахин оролдох</Text>
        </Pressable>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        contentContainerStyle={styles.scrollContent}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        refreshControl={<RefreshControl onRefresh={refresh} refreshing={refreshing} tintColor="#F97316" />}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
      >
        <Animated.View
          style={[
            styles.hero,
            { width, transform: [{ translateY: heroTranslateY }, { scale: heroScale }] },
          ]}
        >
          <RecipeImage
            borderRadius={0}
            imageUrl={recipe.image_url}
            mealType={recipe.meal_type}
            height={HERO_HEIGHT}
            style={styles.heroImage}
            topCornersOnly={false}
          />
          <View style={styles.topOverlay} />
          <View style={styles.bottomOverlay} />
          <View style={styles.topActions}>
            <Pressable onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons color="#FFFFFF" name="arrow-back" size={24} />
            </Pressable>
            <View style={styles.topRightActions}>
              <Pressable onPress={toggleBookmark} style={styles.iconBtn}>
                <Ionicons color="#FFFFFF" name={isBookmarked ? 'star' : 'star-outline'} size={23} />
              </Pressable>
              <Pressable onPress={shareRecipe} style={styles.iconBtn}>
                <Ionicons color="#FFFFFF" name="share-social-outline" size={22} />
              </Pressable>
            </View>
          </View>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroTitle}>{recipe.name_mn}</Text>
            <View style={styles.heroBadges}>
              <Text style={styles.heroBadge}>{getMealTypeLabel(recipe.meal_type)}</Text>
              <Text style={styles.heroBadge}>{recipe.calories} ккал</Text>
              <Text style={styles.heroBadge}>{recipe.prep_minutes} мин</Text>
            </View>
          </View>
        </Animated.View>

        <View style={styles.quickInfoSticky}>
          <View style={styles.quickInfoCard}>
            <InfoItem icon="🕐" label="Бэлтгэх" value={`${recipe.prep_minutes} мин`} />
            <InfoItem icon="🔥" label="Илчлэг" value={`${recipe.calories}`} />
            <InfoItem icon="📊" label="Хүндрэл" value={getDifficultyLabel(recipe.difficulty)} />
            <View style={styles.portionColumn}>
              <Text style={styles.infoIcon}>👤</Text>
              <PortionControl basePortion={basePortion} current={portion} onChange={setPortion} />
            </View>
          </View>
        </View>

        <View style={styles.mainContent}>
          <View style={styles.nutritionCard}>
            <Text style={styles.cardTitle}>Тэжээллэг чанар</Text>
            <MacroBar color="#16A34A" label="Уураг" max={macroMax} value={recipe.protein_g} />
            <MacroBar color="#2563EB" label="Нүүрс ус" max={macroMax} value={recipe.carbs_g} />
            <MacroBar color="#F97316" label="Өөх тос" max={macroMax} value={recipe.fat_g} />
            <Text style={styles.totalCalories}>Нийт: {recipe.calories} ккал</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Эрүүл мэнд</Text>
            {recipe.suitable_for.length > 0 ? (
              <View style={styles.healthBlock}>
                <Text style={styles.healthBlockTitle}>Тохирох ✓</Text>
                <View style={styles.chipRow}>
                  {recipe.suitable_for.map((item) => (
                    <Chip key={item} label={getHealthLabel(item)} tone="green" />
                  ))}
                </View>
              </View>
            ) : null}
            {recipe.avoid_if.length > 0 ? (
              <View style={styles.healthBlock}>
                <Text style={styles.healthBlockTitle}>Зайлсхийх ⚠️</Text>
                <View style={styles.chipRow}>
                  {recipe.avoid_if.map((item) => (
                    <Chip key={item} label={getHealthLabel(item)} tone="red" />
                  ))}
                </View>
              </View>
            ) : null}
            {allergens.length > 0 ? (
              <View style={styles.allergenBox}>
                <Text style={styles.allergenTitle}>Анхааруулга</Text>
                <Text style={styles.allergenText}>Энэ хоолонд: {allergens.join(', ')}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Орц 🥕</Text>
            <Text style={styles.sectionSubtitle}>
              {recipe.ingredients.length} орц, {portion} хүний хэмжээ
            </Text>
            <View style={styles.ingredientsList}>
              {recipe.ingredients.map((ingredient, index) => {
                const key = ingredientKey(index)
                return (
                  <IngredientRow
                    ingredient={ingredient}
                    isChecked={checkedIngredients.has(key)}
                    key={key}
                    multiplier={multiplier}
                    onToggle={() => toggleIngredient(key)}
                  />
                )
              })}
            </View>
            <Pressable onPress={addShoppingList} style={({ pressed }) => [styles.shoppingBtn, pressed && styles.pressed]}>
              <Text style={styles.shoppingText}>Дэлгүүрийн жагсаалтад нэмэх</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Хийх арга 👨‍🍳</Text>
            <View style={styles.stepsList}>
              {steps.map((step) => (
                <View key={step.step_number} style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{step.step_number}</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepText}>{step.instruction_mn}</Text>
                    {step.duration_minutes ? (
                      <Pressable
                        onPress={() => setTimerMinutes(step.duration_minutes)}
                        style={({ pressed }) => [styles.timerBtn, pressed && styles.pressed]}
                      >
                        <Ionicons color="#EA580C" name="timer-outline" size={16} />
                        <Text style={styles.timerBtnText}>Таймер тавих</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.relatedSection}>
            <Text style={styles.sectionTitle}>Ижил төстэй жорууд</Text>
            {relatedQuery.isLoading ? (
              <ActivityIndicator color="#F97316" />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.relatedRow}>
                  {(relatedQuery.data ?? []).map((item) => (
                    <RecipeCard key={item.id} onPress={() => router.push(`/recipe/${item.id}`)} recipe={item} />
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Animated.ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          disabled={isLoggingMeal}
          onPress={logMeal}
          style={({ pressed }) => [styles.eatenBtn, pressed && styles.pressed, isLoggingMeal && styles.disabledBtn]}
        >
          {isLoggingMeal ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.eatenText}>✓ Идлээ</Text>
          )}
        </Pressable>
      </View>

      {timerMinutes ? <RecipeTimer minutes={timerMinutes} onClose={() => setTimerMinutes(null)} visible /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7ED',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  scrollContent: {
    paddingBottom: 118,
  },
  hero: {
    height: HERO_HEIGHT,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  heroImage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  topOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 140,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 150,
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  topActions: {
    position: 'absolute',
    left: 18,
    right: 18,
    top: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRightActions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: 'rgba(17,24,39,0.34)',
  },
  heroTextWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 22,
    gap: 10,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 30,
    color: '#FFFFFF',
  },
  heroBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroBadge: {
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  quickInfoSticky: {
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  quickInfoCard: {
    minHeight: 90,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 12,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5,
  },
  infoItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  infoIcon: {
    fontSize: 18,
  },
  infoValue: {
    maxWidth: '100%',
    fontSize: 13,
    fontWeight: '900',
    color: '#111827',
  },
  infoLabel: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  portionColumn: {
    flex: 1.45,
    alignItems: 'center',
    gap: 4,
  },
  mainContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  card: {
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 14,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  nutritionCard: {
    borderRadius: 18,
    backgroundColor: '#FFF1E5',
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  macroRow: {
    gap: 6,
  },
  macroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  macroLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#374151',
  },
  macroValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6B7280',
  },
  macroTrack: {
    height: 9,
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  macroFill: {
    height: '100%',
    borderRadius: 999,
  },
  totalCalories: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: '900',
    color: '#EA580C',
  },
  healthBlock: {
    gap: 8,
  },
  healthBlockTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#374151',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  healthChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  healthChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  greenChip: {
    backgroundColor: '#DCFCE7',
  },
  greenChipText: {
    color: '#15803D',
  },
  redChip: {
    backgroundColor: '#FEE2E2',
  },
  redChipText: {
    color: '#B91C1C',
  },
  orangeChip: {
    backgroundColor: '#FFEDD5',
  },
  orangeChipText: {
    color: '#EA580C',
  },
  allergenBox: {
    borderRadius: 14,
    backgroundColor: '#FFF7ED',
    padding: 12,
    gap: 3,
  },
  allergenTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#EA580C',
  },
  allergenText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#6B7280',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  sectionSubtitle: {
    marginTop: -8,
    fontSize: 13,
    color: '#6B7280',
  },
  ingredientsList: {
    gap: 2,
  },
  shoppingBtn: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#FFF7ED',
  },
  shoppingText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#EA580C',
  },
  stepsList: {
    gap: 18,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stepNumber: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#F97316',
  },
  stepNumberText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  stepContent: {
    flex: 1,
    gap: 10,
  },
  stepText: {
    fontSize: 16,
    lineHeight: 26,
    color: '#374151',
  },
  timerBtn: {
    height: 38,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 14,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 12,
  },
  timerBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#EA580C',
  },
  relatedSection: {
    gap: 12,
    paddingBottom: 8,
  },
  relatedRow: {
    flexDirection: 'row',
    gap: 14,
    paddingRight: 20,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderTopColor: '#FED7AA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  eatenBtn: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: '#F97316',
  },
  eatenText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  disabledBtn: {
    opacity: 0.7,
  },
  pressed: {
    opacity: 0.84,
  },
  heroSkeleton: {
    height: HERO_HEIGHT,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  loadingContent: {
    padding: 20,
    gap: 12,
  },
  loadingLine: {
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  errorIcon: {
    fontSize: 52,
  },
  errorTitle: {
    marginTop: 12,
    marginBottom: 16,
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
  },
  errorRetry: {
    borderRadius: 16,
    backgroundColor: '#F97316',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  errorRetryText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
})
