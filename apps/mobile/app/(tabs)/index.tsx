import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { FlatList, ListRenderItem, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { RecipeCard } from '../../components/RecipeCard'
import api from '../../lib/api'
import type { Recipe } from '../../lib/types'

type RecipesResponse = {
  data: Recipe[]
  count: number
}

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
  const mealType = getCurrentMealType()
  const { data, error, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['recipes', mealType],
    queryFn: async () => {
      const response = await api.get<RecipesResponse>(`/api/recipes?meal_type=${mealType}&limit=5`)
      return response.data
    },
  })
  const recipes = data?.data ?? []
  const renderRecipe: ListRenderItem<Recipe> = ({ item }) => (
    <RecipeCard onPress={() => router.push(`/recipe/${item.id}`)} recipe={item} />
  )

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl onRefresh={() => void refetch()} refreshing={isRefetching} tintColor="#F97316" />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>{getGreeting()}</Text>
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
              horizontal
              keyExtractor={(item) => item.id}
              renderItem={renderRecipe}
              showsHorizontalScrollIndicator={false}
            />
          ) : null}
        </View>

        <Pressable onPress={() => router.push('/(tabs)/chat')} style={({ pressed }) => [styles.aiBanner, pressed && styles.bannerPressed]}>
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
