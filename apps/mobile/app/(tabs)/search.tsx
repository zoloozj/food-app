import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import SearchResultCard from '../../components/SearchResultCard'
import UpgradeModal from '../../components/UpgradeModal'
import { useSemanticSearch, type SearchRecipeResult } from '../../hooks/useSemanticSearch'
import { supabase } from '../../lib/supabase'

const HINT_CHIPS = [
  'Хурдан өглөөний хоол',
  'Чихрийн шижинд тохирох',
  'Хүүхдэд зориулсан амттай',
  'Илчлэг бага хоол',
  'Гоймонтой мах',
  'Зуны хөнгөн хоол',
  'Спортын дараах уураг ихтэй',
]

type MealFilter = '' | 'breakfast' | 'lunch' | 'dinner' | 'snack'
type CalorieFilter = '' | '0-300' | '300-500' | '500+'
const MEAL_LABELS: Record<MealFilter, string> = {
  '': 'Бүгд',
  breakfast: 'Өглөө',
  lunch: 'Өдөр',
  dinner: 'Орой',
  snack: 'Зууш',
}

type RecentSearch = { id: string; query: string; created_at: string }

function filterByCalorie(recipes: SearchRecipeResult[], filter: CalorieFilter): SearchRecipeResult[] {
  if (!filter) return recipes
  return recipes.filter((r) => {
    if (filter === '0-300') return r.calories <= 300
    if (filter === '300-500') return r.calories > 300 && r.calories <= 500
    return r.calories > 500
  })
}

// ── Shimmer placeholder ──────────────────────────────────────────────────────
function ShimmerCard() {
  return (
    <View style={styles.shimmerCard}>
      <View style={styles.shimmerBadge} />
      <View style={styles.shimmerBody}>
        <View style={styles.shimmerThumb} />
        <View style={styles.shimmerLines}>
          <View style={[styles.shimmerLine, { width: '70%' }]} />
          <View style={[styles.shimmerLine, { width: '45%' }]} />
          <View style={[styles.shimmerLine, { width: '30%' }]} />
        </View>
      </View>
    </View>
  )
}

export default function SearchScreen() {
  const inputRef = useRef<TextInput>(null)
  const [inputText, setInputText] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [mealFilter, setMealFilter] = useState<MealFilter>('')
  const [calorieFilter, setCalorieFilter] = useState<CalorieFilter>('')
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([])
  const [isSlowRequest, setIsSlowRequest] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)

  const { mutate: search, data: searchResult, isPending, reset } = useSemanticSearch()

  // ── Debounce ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(inputText.trim()), 500)
    return () => clearTimeout(timer)
  }, [inputText])

  useEffect(() => {
    if (debouncedQuery.length > 1) {
      doSearch(debouncedQuery)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, mealFilter])

  // ── Slow request indicator (>3s) ────────────────────────────────────────────
  useEffect(() => {
    if (!isPending) {
      setIsSlowRequest(false)
      return
    }
    const timer = setTimeout(() => setIsSlowRequest(true), 3000)
    return () => clearTimeout(timer)
  }, [isPending])

  // ── Load recent searches ────────────────────────────────────────────────────
  const loadRecentSearches = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('search_history')
      .select('id, query, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)
    if (data) setRecentSearches(data as RecentSearch[])
  }, [])

  useEffect(() => {
    void loadRecentSearches()
  }, [loadRecentSearches])

  // ── Save search to history ─────────────────────────────────────────────────
  async function saveSearchHistory(query: string, resultCount: number) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('search_history').insert({ user_id: user.id, query, result_count: resultCount })
  }

  // ── Trigger search ──────────────────────────────────────────────────────────
  function doSearch(query: string) {
    search(
      { query, meal_type: mealFilter || undefined, limit: 10 },
      {
        onSuccess: (data) => {
          if (data.recipes.length > 0) {
            void saveSearchHistory(query, data.recipes.length)
            void loadRecentSearches()
          }
        },
      },
    )
  }

  function handleChipPress(text: string) {
    setInputText(text)
    inputRef.current?.focus()
  }

  function handleClear() {
    setInputText('')
    setDebouncedQuery('')
    reset()
    setMealFilter('')
    setCalorieFilter('')
  }

  const hasQuery = inputText.trim().length > 0
  const recipes = searchResult?.recipes ?? []
  const isLimited = searchResult?.is_limited ?? false
  const filtered = filterByCalorie(recipes, calorieFilter)
  const visibleRecipes = isLimited ? filtered.slice(0, 3) : filtered
  const hiddenCount = isLimited ? Math.max(0, filtered.length - 3) : 0

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Ухаалаг хайлт ✨</Text>
          <Text style={styles.subtitle}>Жорын нэр мэдэхгүй ч хүссэнээ олно</Text>
        </View>

        {/* Search input */}
        <View style={styles.inputRow}>
          <View style={styles.inputWrapper}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              ref={inputRef}
              onChangeText={setInputText}
              placeholder="Жишээ: хүүхдэд зориулсан амттай хоол"
              placeholderTextColor="#9CA3AF"
              returnKeyType="search"
              style={styles.input}
              value={inputText}
            />
            {hasQuery && (
              <Pressable onPress={handleClear} style={styles.clearBtn}>
                <Text style={styles.clearBtnText}>✕</Text>
              </Pressable>
            )}
          </View>
          {/* Microphone placeholder */}
          <View style={styles.micBtn}>
            <Text style={styles.micIcon}>🎤</Text>
          </View>
        </View>

        {/* Slow request indicator */}
        {isPending && isSlowRequest && (
          <View style={styles.slowRow}>
            <ActivityIndicator color="#F97316" size="small" />
            <Text style={styles.slowText}>Удаж байна, хүлээнэ үү...</Text>
          </View>
        )}

        {/* Hint chips — visible only when no query */}
        {!hasQuery && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Жишээ хайлтууд</Text>
            <View style={styles.chipRow}>
              {HINT_CHIPS.map((hint) => (
                <Pressable
                  key={hint}
                  onPress={() => handleChipPress(hint)}
                  style={({ pressed }) => [styles.hintChip, pressed && styles.pressed]}
                >
                  <Text style={styles.hintChipText}>{hint}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Recent searches — visible only when no query */}
        {!hasQuery && recentSearches.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Сүүлд хайсан</Text>
            <View style={styles.recentList}>
              {recentSearches.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => handleChipPress(item.query)}
                  style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
                >
                  <Text style={styles.recentIcon}>🕐</Text>
                  <Text numberOfLines={1} style={styles.recentText}>
                    {item.query}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Filter row — visible after search */}
        {hasQuery && (searchResult ?? isPending) && (
          <View style={styles.filterSection}>
            {/* Meal type filter */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
              {(Object.entries(MEAL_LABELS) as [MealFilter, string][]).map(([value, label]) => (
                <Pressable
                  key={value}
                  onPress={() => setMealFilter(value)}
                  style={[styles.filterChip, mealFilter === value && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, mealFilter === value && styles.filterChipTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Calorie filter */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
              {([['', 'Бүгд'], ['0-300', '0–300 ккал'], ['300-500', '300–500 ккал'], ['500+', '500+ ккал']] as [CalorieFilter, string][]).map(
                ([value, label]) => (
                  <Pressable
                    key={value}
                    onPress={() => setCalorieFilter(value)}
                    style={[styles.filterChip, calorieFilter === value && styles.filterChipActive]}
                  >
                    <Text style={[styles.filterChipText, calorieFilter === value && styles.filterChipTextActive]}>
                      {label}
                    </Text>
                  </Pressable>
                ),
              )}
            </ScrollView>
          </View>
        )}

        {/* Loading shimmer */}
        {isPending && !isSlowRequest && (
          <View style={styles.section}>
            <ShimmerCard />
            <ShimmerCard />
            <ShimmerCard />
          </View>
        )}

        {/* Results */}
        {!isPending && searchResult && (
          <View style={styles.section}>
            {visibleRecipes.length > 0 ? (
              <>
                <Text style={styles.sectionLabel}>
                  {filtered.length} үр дүн
                  {isLimited && filtered.length > 3 ? ` (3 харагдаж байна)` : ''}
                </Text>
                <View style={styles.resultList}>
                  {visibleRecipes.map((recipe) => (
                    <SearchResultCard
                      key={recipe.id}
                      onPress={() => {/* navigate to detail */}}
                      recipe={recipe}
                    />
                  ))}

                  {/* Pro upgrade overlay */}
                  {isLimited && hiddenCount > 0 && (
                    <Pressable
                      onPress={() => setShowUpgrade(true)}
                      style={styles.upgradeOverlay}
                    >
                      <Text style={styles.upgradeIcon}>🔒</Text>
                      <Text style={styles.upgradeTitle}>
                        {hiddenCount} үр дүн нуугдсан байна
                      </Text>
                      <Text style={styles.upgradeSubtitle}>
                        Бүх үр дүн харахын тулд Pro эрх шаардлагатай
                      </Text>
                      <View style={styles.upgradeCta}>
                        <Text style={styles.upgradeCtaText}>Pro болох →</Text>
                      </View>
                    </Pressable>
                  )}
                </View>
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🔍</Text>
                <Text style={styles.emptyTitle}>Илэрцгүй...</Text>
                <Text style={styles.emptySubtitle}>
                  Өөр үг хэрэглэж үзнэ үү
                </Text>
                <View style={styles.emptyHints}>
                  <Text style={styles.emptyHintLabel}>Санал:</Text>
                  <Text style={styles.emptyHintText}>• Илүү ерөнхий үгийг ашиглаарай</Text>
                  <Text style={styles.emptyHintText}>• Монгол хоолны нэрийг туршаарай</Text>
                  <Text style={styles.emptyHintText}>• Орцын нэрээр хайж үзэарай</Text>
                </View>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <UpgradeModal onClose={() => setShowUpgrade(false)} visible={showUpgrade} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7ED',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  // ── Header ────────────────────────────────────────────────────────────────────
  header: {
    paddingTop: 18,
    paddingBottom: 16,
  },
  title: {
    fontSize: 27,
    fontWeight: '900',
    color: '#111827',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: '#6B7280',
  },
  // ── Input ─────────────────────────────────────────────────────────────────────
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    gap: 8,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  searchIcon: {
    fontSize: 18,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    height: '100%',
  },
  clearBtn: {
    padding: 4,
  },
  clearBtnText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '700',
  },
  micBtn: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  micIcon: {
    fontSize: 22,
  },
  // ── Slow indicator ────────────────────────────────────────────────────────────
  slowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  slowText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  // ── Sections ──────────────────────────────────────────────────────────────────
  section: {
    marginBottom: 20,
    gap: 12,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // ── Hint chips ────────────────────────────────────────────────────────────────
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hintChip: {
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  hintChipText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
  },
  // ── Recent searches ───────────────────────────────────────────────────────────
  recentList: {
    gap: 4,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  recentIcon: {
    fontSize: 16,
  },
  recentText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  // ── Filters ───────────────────────────────────────────────────────────────────
  filterSection: {
    gap: 8,
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterChip: {
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterChipActive: {
    backgroundColor: '#F97316',
    borderColor: '#F97316',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  // ── Results ───────────────────────────────────────────────────────────────────
  resultList: {
    gap: 12,
  },
  // ── Upgrade overlay ───────────────────────────────────────────────────────────
  upgradeOverlay: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FED7AA',
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  upgradeIcon: {
    fontSize: 36,
    marginBottom: 4,
  },
  upgradeTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
  },
  upgradeSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  upgradeCta: {
    marginTop: 8,
    borderRadius: 14,
    backgroundColor: '#F97316',
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  upgradeCtaText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  // ── Shimmer ───────────────────────────────────────────────────────────────────
  shimmerCard: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 10,
  },
  shimmerBadge: {
    alignSelf: 'flex-end',
    width: 80,
    height: 22,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  shimmerBody: {
    flexDirection: 'row',
    gap: 14,
  },
  shimmerThumb: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
  },
  shimmerLines: {
    flex: 1,
    gap: 8,
    paddingTop: 4,
  },
  shimmerLine: {
    height: 14,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  // ── Empty ─────────────────────────────────────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 56,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  emptyHints: {
    marginTop: 12,
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
  },
  emptyHintLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 4,
  },
  emptyHintText: {
    fontSize: 13,
    color: '#6B7280',
  },
  pressed: {
    opacity: 0.84,
  },
})
