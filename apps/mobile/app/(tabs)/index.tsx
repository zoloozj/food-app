import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useCallback, useMemo } from 'react'
import { FlatList, ListRenderItem, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { RecipeCard } from '../../components/RecipeCard'
import api from '../../lib/api'
import type { Recipe } from '../../lib/types'

type BookmarkItem = Recipe & {
  bookmark_id: string
  bookmarked_at: string
}
type BookmarksResponse = { bookmarks: BookmarkItem[] }

type RecipesResponse = {
  data: Recipe[]
  count: number
}

const RECIPE_CARD_WIDTH = 200
const RECIPE_CARD_GAP = 14
const RECIPE_CARD_ITEM_WIDTH = RECIPE_CARD_WIDTH + RECIPE_CARD_GAP

function getCurrentMealType(): Recipe['meal_type'] {
  const hour = new Date().getHours()

  if (hour >= 6 && hour <= 11) {
    return 'breakfast'
  }

  if (hour >= 12 && hour <= 17) {
    return 'lunch'
  }

  return 'dinner'
}

function getGreeting() {
  const hour = new Date().getHours()

  if (hour >= 6 && hour <= 11) {
    return 'Өглөөний мэнд! 🌅'
  }

  if (hour >= 12 && hour <= 17) {
    return 'Өдрийн мэнд! ☀️'
  }

  return 'Оройн мэнд! 🌙'
}

function LoadingCards() {
  return (
    <View style={styles.loadingRow}>
      <View style={styles.skeletonCard} />
      <View style={styles.skeletonCard} />
      <View style={styles.skeletonCard} />
    </View>
  )
}

export default function HomeScreen() {
  const router = useRouter()
  const mealType = useMemo(() => getCurrentMealType(), [])
  const greeting = useMemo(() => getGreeting(), [])
  const { data, error, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['recipes', mealType],
    queryFn: async () => {
      const response = await api.get<RecipesResponse>(`/api/recipes?meal_type=${mealType}&limit=5`)
      return response.data
    },
  })
  const recipes = data?.data ?? []
  const openRecipe = useCallback((id: string) => {
    router.push(`/recipe/${id}`)
  }, [router])
  const renderRecipe = useCallback<ListRenderItem<Recipe>>(({ item }) => (
    <RecipeCard onPress={() => openRecipe(item.id)} recipe={item} />
  ), [openRecipe])
  const keyExtractor = useCallback((item: Recipe) => item.id, [])
  const getItemLayout = useCallback(
    (_: ArrayLike<Recipe> | null | undefined, index: number) => ({
      length: RECIPE_CARD_ITEM_WIDTH,
      offset: RECIPE_CARD_ITEM_WIDTH * index,
      index,
    }),
    [],
  )
  const refresh = useCallback(() => {
    void refetch()
  }, [refetch])
  const openChat = useCallback(() => {
    router.push('/(tabs)/chat')
  }, [router])

  const { data: bookmarksData } = useQuery({
    queryKey: ['bookmarks', null],
    queryFn: async () => {
      const { data } = await api.get<BookmarksResponse>('/api/bookmarks?limit=5')
      return data.bookmarks
    },
  })
  const recentBookmarks = bookmarksData ?? []

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl onRefresh={refresh} refreshing={isRefetching} tintColor="#F97316" />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>{greeting}</Text>
          <Text style={styles.subtitle}>Өнөөдөр өөрт тохирох хоолоо сонгоорой</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Өнөөдрийн санал</Text>
          {isLoading ? <LoadingCards /> : null}
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>Хоол татахад алдаа гарлаа</Text>
              <Pressable onPress={() => void refetch()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Дахин оролдох</Text>
              </Pressable>
            </View>
          ) : null}
          {!isLoading && !error && recipes.length === 0 ? <Text style={styles.emptyText}>Хоол олдсонгүй</Text> : null}
          {!isLoading && recipes.length > 0 ? (
            <FlatList
              contentContainerStyle={styles.listContent}
              data={recipes}
              getItemLayout={getItemLayout}
              horizontal
              initialNumToRender={3}
              keyExtractor={keyExtractor}
              maxToRenderPerBatch={4}
              removeClippedSubviews
              renderItem={renderRecipe}
              showsHorizontalScrollIndicator={false}
              windowSize={5}
            />
          ) : null}
        </View>

        {recentBookmarks.length >= 5 ? (
          <View style={[styles.section, styles.bookmarksSection]}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Таны дуртай жорууд ⭐</Text>
              <Pressable onPress={() => router.push('/(tabs)/bookmarks')}>
                <Text style={styles.seeAllText}>Бүгдийг харах →</Text>
              </Pressable>
            </View>
            <FlatList
              contentContainerStyle={styles.listContent}
              data={recentBookmarks}
              getItemLayout={getItemLayout}
              horizontal
              initialNumToRender={3}
              keyExtractor={(item) => item.bookmark_id}
              maxToRenderPerBatch={4}
              removeClippedSubviews
              renderItem={({ item }) => (
                <RecipeCard onPress={() => openRecipe(item.id)} recipe={item} />
              )}
              showsHorizontalScrollIndicator={false}
              windowSize={5}
            />
          </View>
        ) : null}

        <Pressable onPress={openChat} style={({ pressed }) => [styles.aiBanner, pressed && styles.bannerPressed]}>
          <View style={styles.bannerGlow} />
          <View style={styles.bannerContent}>
            <Text style={styles.bannerEyebrow}>AI-тай ярилцах</Text>
            <Text style={styles.bannerTitle}>Хоолны зөвлөгөө авах</Text>
          </View>
          <Ionicons color="#FFFFFF" name="arrow-forward" size={26} />
        </Pressable>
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
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  header: {
    paddingTop: 18,
    paddingBottom: 24,
  },
  greeting: {
    fontSize: 30,
    fontWeight: '900',
    color: '#111827',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    color: '#6B7280',
  },
  section: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  loadingRow: {
    flexDirection: 'row',
    gap: 14,
  },
  skeletonCard: {
    width: 200,
    height: 210,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
  },
  listContent: {
    gap: 14,
    paddingBottom: 8,
  },
  emptyText: {
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    padding: 20,
    textAlign: 'center',
    color: '#6B7280',
  },
  errorBox: {
    borderRadius: 18,
    backgroundColor: '#FEF2F2',
    padding: 16,
    gap: 10,
  },
  errorText: {
    color: '#DC2626',
    fontWeight: '800',
  },
  retryBtn: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  bookmarksSection: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F97316',
  },
  aiBanner: {
    minHeight: 132,
    marginTop: 30,
    overflow: 'hidden',
    borderRadius: 28,
    backgroundColor: '#F97316',
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerPressed: {
    opacity: 0.88,
  },
  bannerGlow: {
    position: 'absolute',
    right: -50,
    top: -70,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#FDBA74',
    opacity: 0.48,
  },
  bannerContent: {
    gap: 8,
  },
  bannerEyebrow: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFEDD5',
  },
  bannerTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: '#FFFFFF',
  },
})
