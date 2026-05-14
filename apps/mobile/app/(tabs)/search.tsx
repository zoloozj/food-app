import { Ionicons } from '@expo/vector-icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { RecipeCardLarge } from '@/components/RecipeCardLarge'
import { Badge } from '@/components/ui/Badge'
import api from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'
import type { SearchRecipeResult } from '@/hooks/useSemanticSearch'
import type { Recipe } from '@/lib/types'

const SUGGESTED_QUERIES = [
  'Хурдан өглөөний хоол',
  'Хүүхдэд тохирох амттай',
  'Илчлэг бага оройн хоол',
  'Уураг ихтэй фитнес',
  'Чихрийн шижинд тохирох',
  'Зуны хөнгөн салат',
  'Веган фитнес хоол',
  'Хүүхдэд тохирох өглөөний',
  'Монгол оройн хоол',
]

const CATEGORIES = [
  { id: 'breakfast',  label: 'Өглөөний',  emoji: '🥐', query: 'өглөөний хоол' },
  { id: 'lunch',      label: 'Өдрийн',    emoji: '🍽️', query: 'өдрийн хоол' },
  { id: 'dinner',     label: 'Оройн',     emoji: '🌙', query: 'оройн хоол' },
  { id: 'snack',      label: 'Зууш',      emoji: '🥨', query: 'зууш хөнгөн хоол' },
  { id: 'fitness',    label: 'Фитнес',    emoji: '💪', query: 'фитнес уураг ихтэй' },
  { id: 'vegan',      label: 'Vegan',     emoji: '🥕', query: 'веган ургамлан хоол' },
  { id: 'vegetarian', label: 'Цагаан',    emoji: '🥗', query: 'цагаан хоол мах багатай' },
  { id: 'kids',       label: 'Хүүхэд',    emoji: '👶', query: 'хүүхдэд тохирох амттай' },
  { id: 'world',      label: 'Дэлхий',    emoji: '🌍', query: 'олон улсын хоол' },
  { id: 'mongol',     label: 'Монгол',    emoji: '🥟', query: 'монгол уламжлалт хоол' },
  { id: 'pastry',     label: 'Нарийн боов', emoji: '🧁', query: 'нарийн боов торт бялуу cake pastry' },
  { id: 'drinks',     label: 'Ундаа',     emoji: '🥤', query: 'smoothie cocktail juice ундаа уух зүйл' },
]

type RecipesResponse = {
  recipes?: Recipe[]
  data?: Recipe[]
}

type SearchResponse = {
  recipes?: SearchRecipeResult[]
}

type DisplayRecipe = Recipe | SearchRecipeResult

function getRecipes(response: RecipesResponse): Recipe[] {
  return response.recipes ?? response.data ?? []
}

function buildCombinedQuery(categoryIds: string[]): string {
  const queries = categoryIds
    .map(id => CATEGORIES.find(c => c.id === id)?.query ?? id)
    .join(', ')
  return queries
}

function getCategoryLabel(id: string): string {
  return CATEGORIES.find(c => c.id === id)?.label ?? id
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ category?: string }>()

  const { data: session } = useQuery({
    queryKey: ['session'],
    queryFn: () => supabase.auth.getSession().then((r) => r.data.session),
    staleTime: Infinity,
  })

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [activeCategories, setActiveCategories] = useState<string[]>(
    params.category ? [params.category] : []
  )
  const [aiResults, setAiResults] = useState<SearchRecipeResult[]>([])
  const [hasAiSearched, setHasAiSearched] = useState(false)
  const prevCategories = useRef<string[]>(activeCategories)

  // Params-аас category авах (home screen-аас)
  useEffect(() => {
    if (params.category) {
      setActiveCategories([params.category])
      setQuery('')
      setDebouncedQuery('')
      setAiResults([])
      setHasAiSearched(false)
    }
  }, [params.category])

  // 2+ категори сонгоход автоматаар AI хайлт ажиллуулна
  useEffect(() => {
    if (
      activeCategories.length >= 2 &&
      JSON.stringify(activeCategories) !== JSON.stringify(prevCategories.current)
    ) {
      prevCategories.current = activeCategories
      const combinedQuery = buildCombinedQuery(activeCategories)
      setQuery('')
      setDebouncedQuery('')
      runAiSearch(combinedQuery)
    } else {
      prevCategories.current = activeCategories
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategories])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 500)
    return () => clearTimeout(timer)
  }, [query])

  // Ганц категорийн DB хайлт
  const singleCategory = activeCategories.length === 1 ? activeCategories[0] : null

  const {
    data: categoryRecipes,
    isLoading: categoryLoading,
    isError: categoryError,
  } = useQuery({
    queryKey: ['category-recipes', singleCategory],
    queryFn: async () => {
      if (!singleCategory) return []
      const res = await api.get<RecipesResponse>('/api/recipes', {
        params: { category: singleCategory, limit: 20, fallback: false },
      })
      return getRecipes(res.data)
    },
    enabled: !!singleCategory && !hasAiSearched,
  })

  const {
    mutate: runAiSearch,
    isPending: aiLoading,
    isError: aiError,
  } = useMutation({
    mutationFn: async (searchText: string) => {
      if (session) {
        const res = await api.post<SearchResponse>('/api/ai/search', {
          query: searchText,
          limit: 10,
          ...(activeCategories.length > 0 ? { categories: activeCategories } : {}),
        })
        return (res.data.recipes ?? []) as SearchRecipeResult[]
      }
      // Guest: basic text search via public /api/recipes
      const res = await api.get<RecipesResponse>('/api/recipes', {
        params: { q: searchText, limit: 10, sort: 'popular' },
      })
      return getRecipes(res.data) as unknown as SearchRecipeResult[]
    },
    onSuccess: (data) => {
      setAiResults(data)
      setHasAiSearched(true)
    },
  })

  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      setActiveCategories([])
      runAiSearch(debouncedQuery)
    } else if (debouncedQuery.length === 0) {
      setAiResults([])
      setHasAiSearched(false)
    }
  }, [debouncedQuery, runAiSearch])

  function handleQueryChange(text: string) {
    setQuery(text)
  }

  function handleSuggestedTap(text: string) {
    setQuery(text)
    setActiveCategories([])
    Keyboard.dismiss()
  }

  function handleCategoryTap(categoryId: string) {
    setQuery('')
    setDebouncedQuery('')
    setActiveCategories(prev => {
      if (prev.includes(categoryId)) {
        // Хасах
        const next = prev.filter(id => id !== categoryId)
        if (next.length === 0) {
          setAiResults([])
          setHasAiSearched(false)
        }
        return next
      }
      if (prev.length >= 3) return prev // Хамгийн их 3
      return [...prev, categoryId]
    })
    Keyboard.dismiss()
  }

  function clearAll() {
    setQuery('')
    setDebouncedQuery('')
    setActiveCategories([])
    setAiResults([])
    setHasAiSearched(false)
  }

  const isMultiCategory = activeCategories.length >= 2
  const displayRecipes: DisplayRecipe[] = hasAiSearched
    ? aiResults
    : singleCategory
      ? categoryRecipes ?? []
      : []

  const isLoading = aiLoading || (!!singleCategory && categoryLoading)
  const hasError = aiError || (!!singleCategory && categoryError)
  const showInitial = !hasAiSearched && activeCategories.length === 0 && query.length === 0
  const loadingText = isMultiCategory
    ? `${activeCategories.map(getCategoryLabel).join(' + ')} хайж байна...`
    : query.length > 0
      ? 'AI шинжилж байна...'
      : 'Жор татаж байна...'

  const hasInput = query.length > 0 || activeCategories.length > 0

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: Theme.space.xl, paddingTop: Theme.space.md }}>
        <Text
          style={{
            fontSize: Theme.font.xxl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginBottom: 6,
            letterSpacing: 0,
          }}
        >
          Жор хайх
        </Text>
        <Text
          style={{
            fontSize: Theme.font.sm,
            color: Theme.colors.textSecondary,
            marginBottom: Theme.space.lg,
          }}
        >
          AI хайлт · Ангилал (3 хүртэл) нэгтгэж хайх
        </Text>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: Theme.colors.surface,
            borderRadius: Theme.radius.lg,
            borderWidth: 0.5,
            borderColor: Theme.colors.borderLight,
            paddingHorizontal: Theme.space.md,
            height: 48,
          }}
        >
          <Ionicons name="sparkles" size={18} color={Theme.colors.primary} />
          <TextInput
            value={query}
            onChangeText={handleQueryChange}
            placeholder="AI-аар хайх: хүүхдэд тохирох амттай"
            placeholderTextColor={Theme.colors.textMuted}
            accessibilityLabel="Жор хайх"
            accessibilityHint="AI ашиглан жор хайхад үг эсвэл өгүүлбэр оруулна уу"
            accessibilityRole="search"
            style={{
              flex: 1,
              fontSize: Theme.font.sm,
              color: Theme.colors.text,
              fontFamily: Theme.font.family,
              marginLeft: 10,
            }}
            returnKeyType="search"
          />
          {hasInput ? (
            <Pressable
              onPress={clearAll}
              hitSlop={8}
              accessibilityLabel="Хайлт цэвэрлэх"
              accessibilityRole="button"
            >
              <Ionicons name="close-circle" size={20} color={Theme.colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* Сонгосон категориуд + hint */}
        {activeCategories.length > 0 && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6,
              marginTop: Theme.space.sm,
            }}
          >
            {activeCategories.map(id => (
              <Pressable
                key={id}
                onPress={() => handleCategoryTap(id)}
                accessibilityLabel={`${getCategoryLabel(id)} ангилал хасах`}
                accessibilityRole="button"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: Theme.colors.primary,
                  borderRadius: Theme.radius.full,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: Theme.font.sm, color: '#fff', fontFamily: Theme.font.familyMedium }}>
                  {getCategoryLabel(id)}
                </Text>
                <Ionicons name="close" size={12} color="#fff" />
              </Pressable>
            ))}
            {activeCategories.length === 1 && (
              <Text style={{ fontSize: Theme.font.xs, color: Theme.colors.textMuted }}>
                + нэмж нэгтгэж хайх
              </Text>
            )}
            {isMultiCategory && (
              <View
                style={{
                  backgroundColor: Theme.colors.primaryLight,
                  borderRadius: Theme.radius.full,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: Theme.font.xs, color: Theme.colors.primaryDark, fontFamily: Theme.font.familyMedium }}>
                  AI нэгтгэж хайна
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, marginTop: Theme.space.lg }}
      >
        {/* Category chips */}
        <View style={{ marginBottom: Theme.space.lg }}>
          <Text
            style={{
              fontSize: Theme.font.xs,
              color: Theme.colors.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0,
              paddingHorizontal: Theme.space.xl,
              marginBottom: Theme.space.sm,
            }}
          >
            Ангилал
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: Theme.space.xl,
              gap: Theme.space.sm,
            }}
          >
            {CATEGORIES.map((category) => {
              const isActive = activeCategories.includes(category.id)
              return (
                <Pressable
                  key={category.id}
                  onPress={() => handleCategoryTap(category.id)}
                  accessibilityLabel={category.label}
                  accessibilityRole="button"
                  accessibilityHint={isActive ? 'Сонгогдсон. Болиулахын тулд дар' : 'Энэ ангилалаар шүүх'}
                  accessibilityState={{ selected: isActive }}
                  style={({ pressed }) => ({
                    backgroundColor: isActive ? Theme.colors.primary : Theme.colors.surface,
                    borderRadius: Theme.radius.full,
                    paddingHorizontal: Theme.space.md,
                    paddingVertical: 8,
                    borderWidth: isActive ? 0 : 0.5,
                    borderColor: Theme.colors.borderLight,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    opacity: pressed ? 0.9 : 1,
                  })}
                >
                  <Text style={{ fontSize: 16 }}>{category.emoji}</Text>
                  <Text
                    style={{
                      fontSize: Theme.font.sm,
                      color: isActive ? Theme.colors.textInverse : Theme.colors.text,
                      fontFamily: Theme.font.familyMedium,
                    }}
                  >
                    {category.label}
                  </Text>
                </Pressable>
              )
            })}
          </ScrollView>
        </View>

        {/* Suggested queries */}
        {showInitial ? (
          <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.lg }}>
            <Text
              style={{
                fontSize: Theme.font.xs,
                color: Theme.colors.textMuted,
                textTransform: 'uppercase',
                letterSpacing: 0,
                marginBottom: Theme.space.sm,
              }}
            >
              AI-аар хайх жишээ
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SUGGESTED_QUERIES.map((suggestion) => (
                <Pressable
                  key={suggestion}
                  onPress={() => handleSuggestedTap(suggestion)}
                  accessibilityLabel={suggestion}
                  accessibilityRole="button"
                  accessibilityHint="Энэ хайлтын жишээг ашиглах"
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? Theme.colors.primaryLight : Theme.colors.surface,
                    borderRadius: Theme.radius.full,
                    paddingHorizontal: Theme.space.md,
                    paddingVertical: 8,
                    borderWidth: 0.5,
                    borderColor: Theme.colors.borderLight,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  })}
                >
                  <Ionicons name="sparkles" size={12} color={Theme.colors.primary} />
                  <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.text }}>
                    {suggestion}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Loading */}
        {isLoading ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <ActivityIndicator color={Theme.colors.primary} />
            <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textMuted, marginTop: 12 }}>
              {loadingText}
            </Text>
          </View>
        ) : null}

        {/* Error */}
        {hasError && !isLoading ? (
          <View style={{ paddingHorizontal: Theme.space.xl }}>
            <View
              style={{
                borderRadius: Theme.radius.lg,
                backgroundColor: '#FEF2F2',
                borderWidth: 0.5,
                borderColor: '#FECACA',
                padding: Theme.space.lg,
              }}
            >
              <Text
                style={{
                  fontSize: Theme.font.base,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.danger,
                  marginBottom: 4,
                }}
              >
                Хайлт хийхэд алдаа гарлаа
              </Text>
              <Text style={{ fontSize: Theme.font.sm, color: '#991B1B', lineHeight: 20 }}>
                Интернэт эсвэл серверийн холболтоо шалгаад дахин оролдоно уу.
              </Text>
            </View>
          </View>
        ) : null}

        {/* Results */}
        {!isLoading && !hasError && !showInitial ? (
          <View style={{ paddingHorizontal: Theme.space.xl }}>
            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Theme.space.md }}>
              {isMultiCategory || hasAiSearched ? (
                <Badge label={`${displayRecipes.length} жор`} variant="info" size="md" />
              ) : null}
              {singleCategory && !hasAiSearched ? (
                <Text style={{ fontSize: Theme.font.lg, fontFamily: Theme.font.familyMedium, color: Theme.colors.text }}>
                  {getCategoryLabel(singleCategory)} жор · {displayRecipes.length}
                </Text>
              ) : null}
            </View>

            {displayRecipes.length > 0 ? (
              <View style={{ gap: Theme.space.md }}>
                {displayRecipes.map((recipe) => (
                  <RecipeCardLarge key={recipe.id} recipe={recipe} />
                ))}
              </View>
            ) : (
              <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                <Text style={{ fontSize: 40, marginBottom: 12 }}>🔍</Text>
                <Text
                  style={{
                    fontSize: Theme.font.base,
                    fontFamily: Theme.font.familyMedium,
                    color: Theme.colors.text,
                    marginBottom: 4,
                  }}
                >
                  Илэрц олдсонгүй
                </Text>
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    color: Theme.colors.textMuted,
                    textAlign: 'center',
                    lineHeight: 20,
                  }}
                >
                  {hasAiSearched || isMultiCategory
                    ? 'Өөр хослол эсвэл үг хэрэглэж үзнэ үү'
                    : 'Энэ ангилалд жор байхгүй байна'}
                </Text>
              </View>
            )}
          </View>
        ) : null}

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  )
}
