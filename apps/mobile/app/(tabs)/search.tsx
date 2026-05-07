import { Ionicons } from '@expo/vector-icons'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ImageShimmer } from '../../components/ImageShimmer'
import { RecipeCardLarge } from '../../components/RecipeCardLarge'
import { useSemanticSearch, type SearchRecipeResult } from '../../hooks/useSemanticSearch'
import { hapticSelection } from '../../lib/haptics'
import { supabase } from '../../lib/supabase'

const EXAMPLE_QUERIES = [
  'Хурдан өглөөний хоол',
  'Хүүхдэд тохирох амттай',
  'Илчлэг бага оройн хоол',
  'Гоймонтой мах',
  'Чихрийн шижинд тохирох',
  'Зуны хөнгөн салат',
  'Уураг ихтэй фитнес хоол',
]

type MealFilter = 'all' | 'breakfast' | 'lunch' | 'dinner' | 'snack'
type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard'
type CalorieFilter = 'all' | 'lt300' | '300to500' | 'gt500'
type RecentSearch = { id: string; query: string; created_at: string }

type FilterChip =
  | { type: 'all'; label: string }
  | { type: 'meal'; label: string; value: MealFilter }
  | { type: 'difficulty'; label: string; value: DifficultyFilter }
  | { type: 'calorie'; label: string; value: CalorieFilter }

const FILTER_CHIPS: FilterChip[] = [
  { type: 'all', label: 'Бүгд' },
  { type: 'meal', value: 'breakfast', label: 'Өглөө' },
  { type: 'meal', value: 'lunch', label: 'Өдөр' },
  { type: 'meal', value: 'dinner', label: 'Орой' },
  { type: 'meal', value: 'snack', label: 'Зууш' },
  { type: 'difficulty', value: 'easy', label: 'Хялбар' },
  { type: 'difficulty', value: 'medium', label: 'Дунд' },
  { type: 'difficulty', value: 'hard', label: 'Хэцүү' },
  { type: 'calorie', value: 'lt300', label: '<300 ккал' },
  { type: 'calorie', value: '300to500', label: '300-500' },
  { type: 'calorie', value: 'gt500', label: '500+' },
]

function filterRecipes(
  recipes: SearchRecipeResult[],
  difficulty: DifficultyFilter,
  calories: CalorieFilter,
): SearchRecipeResult[] {
  return recipes.filter((recipe) => {
    if (difficulty !== 'all' && recipe.difficulty !== difficulty) return false
    if (calories === 'lt300') return recipe.calories < 300
    if (calories === '300to500') return recipe.calories >= 300 && recipe.calories <= 500
    if (calories === 'gt500') return recipe.calories > 500
    return true
  })
}

function ResultSkeleton() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage}>
        <ImageShimmer />
      </View>
      <View style={styles.skeletonBody}>
        <View style={[styles.skeletonLine, { width: '74%' }]} />
        <View style={[styles.skeletonLine, { width: '94%' }]} />
        <View style={[styles.skeletonLine, { width: '62%' }]} />
      </View>
    </View>
  )
}

export default function SearchScreen() {
  const inputRef = useRef<TextInput>(null)
  const [inputText, setInputText] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [mealFilter, setMealFilter] = useState<MealFilter>('all')
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all')
  const [calorieFilter, setCalorieFilter] = useState<CalorieFilter>('all')
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const {
    data: searchData,
    isError,
    isPending,
    mutateAsync: searchAsync,
    reset: resetSearch,
  } = useSemanticSearch()

  const loadRecentSearches = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const user = session?.user
    if (!user) return

    const { data } = await supabase
      .from('search_history')
      .select('id, query, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)

    if (data) setRecentSearches(data as RecentSearch[])
  }, [])

  const saveSearchHistory = useCallback(
    async (query: string, resultCount: number) => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) return
      const recentSearch = { id: `${Date.now()}`, query, created_at: new Date().toISOString() }
      setRecentSearches((prev) => [recentSearch, ...prev.filter((item) => item.query !== query)].slice(0, 5))
      await supabase.from('search_history').insert({ user_id: user.id, query, result_count: resultCount })
    },
    [],
  )

  const executeSearch = useCallback(
    async (query: string) => {
      const cleanQuery = query.trim()
      if (cleanQuery.length < 2) return

      try {
        const result = await searchAsync({
          query: cleanQuery,
          meal_type: mealFilter === 'all' ? undefined : mealFilter,
          limit: 10,
        })
        await saveSearchHistory(cleanQuery, result.recipes.length)
      } catch {
        // mutation state renders the retry block
      }
    },
    [mealFilter, saveSearchHistory, searchAsync],
  )

  useEffect(() => {
    void loadRecentSearches()
  }, [loadRecentSearches])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(inputText.trim()), 500)
    return () => clearTimeout(timer)
  }, [inputText])

  useEffect(() => {
    if (debouncedQuery.length > 1) {
      void executeSearch(debouncedQuery)
    }
  }, [debouncedQuery, executeSearch])

  async function chooseQuery(query: string) {
    hapticSelection()
    setInputText(query)
    setDebouncedQuery(query.trim())
    inputRef.current?.focus()
  }

  async function clearInput() {
    hapticSelection()
    setInputText('')
    setDebouncedQuery('')
    setMealFilter('all')
    setDifficultyFilter('all')
    setCalorieFilter('all')
    resetSearch()
  }

  async function clearHistory() {
    hapticSelection()
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const user = session?.user
    if (!user) return
    await supabase.from('search_history').delete().eq('user_id', user.id)
    setRecentSearches([])
  }

  async function applyFilter(chip: FilterChip) {
    hapticSelection()
    if (chip.type === 'all') {
      setMealFilter('all')
      setDifficultyFilter('all')
      setCalorieFilter('all')
      return
    }
    if (chip.type === 'meal') setMealFilter(chip.value)
    if (chip.type === 'difficulty') setDifficultyFilter(chip.value)
    if (chip.type === 'calorie') setCalorieFilter(chip.value)
  }

  async function refresh() {
    setRefreshing(true)
    await loadRecentSearches()
    if (debouncedQuery.length > 1) {
      await executeSearch(debouncedQuery)
    }
    setRefreshing(false)
  }

  function retry() {
    if (debouncedQuery.length > 1) void executeSearch(debouncedQuery)
  }

  const hasQuery = inputText.trim().length > 0
  const recipes = searchData?.recipes ?? []
  const filteredRecipes = useMemo(
    () => filterRecipes(recipes, difficultyFilter, calorieFilter),
    [calorieFilter, difficultyFilter, recipes],
  )
  const filtersAreDefault = mealFilter === 'all' && difficultyFilter === 'all' && calorieFilter === 'all'

  function isChipActive(chip: FilterChip): boolean {
    if (chip.type === 'all') return filtersAreDefault
    if (chip.type === 'meal') return mealFilter === chip.value
    if (chip.type === 'difficulty') return difficultyFilter === chip.value
    return calorieFilter === chip.value
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl onRefresh={refresh} refreshing={refreshing} tintColor="#F97316" />}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Жор хайх</Text>
          <Text style={styles.subtitle}>Жорын нэр мэдэхгүй ч хүссэнээ олно</Text>
        </View>

        <View style={styles.stickySearch}>
          <View style={styles.inputWrapper}>
            <Ionicons color="#9CA3AF" name="search-outline" size={21} />
            <TextInput
              ref={inputRef}
              onChangeText={setInputText}
              onSubmitEditing={() => {
                const clean = inputText.trim()
                setDebouncedQuery(clean)
              }}
              placeholder="Юу идэхийг хүсэж байна?"
              placeholderTextColor="#9CA3AF"
              returnKeyType="search"
              style={styles.input}
              value={inputText}
            />
            {hasQuery ? (
              <Pressable onPress={clearInput} style={styles.clearBtn}>
                <Ionicons color="#9CA3AF" name="close-circle" size={21} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {!hasQuery ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Жишээ хайлт</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.horizontalChips}>
                {EXAMPLE_QUERIES.map((query) => (
                  <Pressable key={query} onPress={() => void chooseQuery(query)} style={styles.exampleChip}>
                    <Text style={styles.exampleChipText}>{query}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {!hasQuery && recentSearches.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Сүүлд хайсан</Text>
              <Pressable onPress={clearHistory}>
                <Text style={styles.clearHistoryText}>Бүгдийг цэвэрлэх</Text>
              </Pressable>
            </View>
            <View style={styles.recentList}>
              {recentSearches.map((item) => (
                <Pressable key={item.id} onPress={() => void chooseQuery(item.query)} style={styles.recentRow}>
                  <Text style={styles.recentIcon}>🕐</Text>
                  <Text numberOfLines={1} style={styles.recentText}>
                    {item.query}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {hasQuery ? (
          <View style={styles.filtersSection}>
            {searchData ? (
              <Text style={styles.resultCount}>{filteredRecipes.length} жор олдлоо</Text>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.horizontalChips}>
                {FILTER_CHIPS.map((chip) => {
                  const active = isChipActive(chip)
                  return (
                    <Pressable
                      key={`${chip.type}-${chip.label}`}
                      onPress={() => void applyFilter(chip)}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                    >
                      <Text style={[styles.filterText, active && styles.filterTextActive]}>{chip.label}</Text>
                    </Pressable>
                  )
                })}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {isPending ? (
          <View style={styles.section}>
            <ResultSkeleton />
            <ResultSkeleton />
            <ResultSkeleton />
          </View>
        ) : null}

        {isError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Хайлт хийхэд алдаа гарлаа</Text>
            <Text style={styles.errorSubtitle}>Интернэт эсвэл серверийн холболтоо шалгаад дахин оролдоно уу.</Text>
            <Pressable onPress={retry} style={styles.retryBtn}>
              <Text style={styles.retryText}>Дахин оролдох</Text>
            </Pressable>
          </View>
        ) : null}

        {!isPending && searchData ? (
          <View style={styles.section}>
            {filteredRecipes.length > 0 ? (
              <View style={styles.resultList}>
                {filteredRecipes.map((recipe) => (
                  <RecipeCardLarge key={recipe.id} recipe={recipe} />
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🤔</Text>
                <Text style={styles.emptyTitle}>Илрэц олдсонгүй</Text>
                <Text style={styles.emptySubtitle}>Өөр үг хэрэглэж үзнэ үү</Text>
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7ED',
  },
  scrollContent: {
    paddingBottom: 42,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#111827',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: '#6B7280',
  },
  stickySearch: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    backgroundColor: '#FFF7ED',
  },
  inputWrapper: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 17,
    color: '#111827',
  },
  clearBtn: {
    padding: 2,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 22,
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#111827',
  },
  clearHistoryText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F97316',
  },
  horizontalChips: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 20,
  },
  exampleChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FED7AA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  exampleChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  recentList: {
    gap: 8,
  },
  recentRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
  },
  recentIcon: {
    fontSize: 16,
  },
  recentText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
  },
  filtersSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  resultCount: {
    fontSize: 15,
    fontWeight: '900',
    color: '#111827',
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  filterChipActive: {
    borderColor: '#F97316',
    backgroundColor: '#F97316',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6B7280',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  resultList: {
    gap: 14,
  },
  skeletonCard: {
    overflow: 'hidden',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  skeletonImage: {
    height: 160,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  skeletonBody: {
    padding: 16,
    gap: 10,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E5E7EB',
  },
  errorBox: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    padding: 16,
    gap: 8,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#991B1B',
  },
  errorSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#B91C1C',
  },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 38,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 54,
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
})
