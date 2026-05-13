import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { RecipeCardCompact } from '@/components/RecipeCardCompact'
import api from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'
import type { Recipe } from '@/lib/types'

type MealType = 'breakfast' | 'lunch' | 'dinner'

type UserProfile = {
  id: string
  email?: string
  age: number | null
  weight_kg: number | null
  height_cm: number | null
  goal: string | null
  conditions: string[] | null
  allergies: string[] | null
  activity_level: string | null
  food_style: string | null
}

type RecipesResponse = {
  recipes?: Recipe[]
  data?: Recipe[]
}

type RecommendResponse = {
  recipes?: Array<Recipe & { reason?: string; tip?: string }>
}

const CATEGORY_ITEMS = [
  { id: 'breakfast', label: 'Өглөө', emoji: '🥐' },
  { id: 'lunch', label: 'Өдөр', emoji: '🍽️' },
  { id: 'dinner', label: 'Орой', emoji: '🌙' },
  { id: 'snack', label: 'Зууш', emoji: '🥨' },
  { id: 'fitness', label: 'Фитнес', emoji: '💪' },
  { id: 'vegan', label: 'Vegan', emoji: '🥕' },
  { id: 'kids', label: 'Хүүхэд', emoji: '👶' },
  { id: 'world', label: 'Дэлхий', emoji: '🌍' },
]

function getRecipes(response: RecipesResponse): Recipe[] {
  return response.recipes ?? response.data ?? []
}

function getGreeting(): { greeting: string; meal: MealType; mealLabel: string } {
  const hour = new Date().getHours()
  if (hour < 11) {
    return { greeting: 'Өглөөний мэнд', meal: 'breakfast', mealLabel: 'Өглөөний хоол' }
  }
  if (hour < 17) {
    return { greeting: 'Өдрийн мэнд', meal: 'lunch', mealLabel: 'Өдрийн хоол' }
  }
  return { greeting: 'Оройн мэнд', meal: 'dinner', mealLabel: 'Оройн хоол' }
}

export default function HomeScreen() {
  const router = useRouter()
  const { greeting, meal, mealLabel } = getGreeting()
  const [refreshing, setRefreshing] = useState(false)

  const { data: profile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) return null
      const { data } = await supabase.from('user_profiles').select('*').eq('id', session.user.id).single()
      return data ? { ...(data as UserProfile), email: session.user.email } : null
    },
  })

  const {
    data: todaysRecipes,
    isLoading: todayLoading,
    refetch: refetchToday,
  } = useQuery({
    queryKey: ['todays-recipes', meal, profile?.id],
    enabled: profile !== undefined,
    queryFn: async () => {
      if (profile) {
        try {
          const foodStyles = profile.food_style?.split(',').filter(Boolean) ?? []
          const res = await api.post<RecommendResponse>('/api/ai/recommend', {
            meal_type: meal,
            user: {
              age: profile.age ?? 0,
              weightKg: profile.weight_kg ?? 0,
              heightCm: profile.height_cm ?? 0,
              goal: profile.goal ?? 'maintain',
              conditions: profile.conditions ?? [],
              allergies: profile.allergies ?? [],
              activityLevel: profile.activity_level ?? 'medium',
              foodStyles,
            },
          })
          const recommended = res.data?.recipes ?? []
          if (recommended.length > 0) return recommended as Recipe[]
        } catch {
          // fall through to generic recipes
        }
      }

      const res = await api.get<RecipesResponse>('/api/recipes', {
        params: { meal_type: meal, limit: 5, sort: 'popular' },
      })
      const recipes = getRecipes(res.data)
      if (recipes.length > 0) return recipes

      const fallback = await api.get<RecipesResponse>('/api/recipes', {
        params: { limit: 5, sort: 'latest' },
      })
      return getRecipes(fallback.data)
    },
  })

  const { data: latestRecipes, refetch: refetchLatest } = useQuery({
    queryKey: ['latest-recipes'],
    queryFn: async () => {
      const res = await api.get<RecipesResponse>('/api/recipes', {
        params: { limit: 6, sort: 'latest' },
      })
      return getRecipes(res.data)
    },
  })

  const { data: discoverRecipes, refetch: refetchDiscover } = useQuery({
    queryKey: ['discover-recipes'],
    queryFn: async () => {
      const res = await api.get<RecipesResponse>('/api/recipes', {
        params: { limit: 8, sort: 'random' },
      })
      return getRecipes(res.data)
    },
  })

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([refetchToday(), refetchLatest(), refetchDiscover()])
    } finally {
      setRefreshing(false)
    }
  }, [refetchDiscover, refetchLatest, refetchToday])

  const primaryRecipes = todaysRecipes?.length
    ? todaysRecipes
    : latestRecipes?.length
      ? latestRecipes.slice(0, 5)
      : discoverRecipes?.slice(0, 5) ?? []
  const matchedMeal = primaryRecipes[0]?.meal_type === meal
  const sectionTitle = matchedMeal ? 'Өнөөдрийн санал' : 'Сонгомол жорууд'
  const sectionSubtitle = matchedMeal ? mealLabel : 'Чамд тохирсон жорууд'
  const initial = profile?.email?.[0]?.toUpperCase() ?? '?'

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      {/* TEST: Remove this block after verifying ErrorBoundary works */}
      {__DEV__ ? (
        <Pressable
          onPress={() => { throw new Error('ErrorBoundary test — remove me') }}
          style={{ backgroundColor: '#DC2626', padding: 8, alignItems: 'center' }}
        >
          <Text style={{ color: '#fff', fontSize: 11 }}>⚠️ DEV: Test ErrorBoundary</Text>
        </Pressable>
      ) : null}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Theme.colors.primary}
          />
        }
      >
        <View
          style={{
            paddingHorizontal: Theme.space.xl,
            paddingTop: Theme.space.md,
            paddingBottom: Theme.space.lg,
          }}
        >
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: Theme.font.sm,
                  color: Theme.colors.textSecondary,
                  fontFamily: Theme.font.family,
                }}
              >
                {greeting} 👋
              </Text>
              {/* <Text
                style={{
                  fontSize: Theme.font.xxl,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.text,
                  marginTop: 2,
                  letterSpacing: 0,
                }}
              >
                Ямар хоол хийх вэ?
              </Text> */}
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              accessibilityLabel="Профайл харах"
              accessibilityRole="button"
              accessibilityHint="Хувийн профайл хуудас руу очно"
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: Theme.colors.primaryLight,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.primaryText,
                }}
              >
                {initial}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={{ marginBottom: Theme.space.xl }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: Theme.space.xl,
              marginBottom: Theme.space.md,
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: Theme.font.lg,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.text,
                }}
              >
                {sectionTitle}
              </Text>
              <Text
                style={{
                  fontSize: Theme.font.xs,
                  color: Theme.colors.textMuted,
                  marginTop: 2,
                }}
              >
                {sectionSubtitle}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/search')}
              accessibilityLabel="Бүгд харах"
              accessibilityRole="link"
              accessibilityHint="Бүх жорыг хайлтын хуудсаас харна"
            >
              <Text
                style={{
                  fontSize: Theme.font.sm,
                  color: Theme.colors.primary,
                  fontFamily: Theme.font.familyMedium,
                }}
              >
                Бүгд
              </Text>
            </Pressable>
          </View>

          {todayLoading ? (
            <View style={{ alignItems: 'center', paddingVertical: 40 }}>
              <ActivityIndicator color={Theme.colors.primary} />
            </View>
          ) : primaryRecipes.length > 0 ? (
            <FlatList
              horizontal
              data={primaryRecipes}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: Theme.space.xl,
                gap: Theme.space.md,
              }}
              renderItem={({ item }) => <RecipeCardCompact recipe={item} />}
            />
          ) : null}
        </View>

        <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.xl }}>
          <Pressable
            onPress={() => router.push('/chat')}
            accessibilityLabel="AI зөвлөгч нээх"
            accessibilityRole="button"
            accessibilityHint="Хоолны асуулт асуух чат нээнэ"
            style={({ pressed }) => ({
              backgroundColor: Theme.colors.surface,
              borderRadius: Theme.radius.lg,
              padding: Theme.space.lg,
              flexDirection: 'row',
              alignItems: 'center',
              borderLeftWidth: 3,
              borderLeftColor: Theme.colors.primary,
              borderTopWidth: 0.5,
              borderRightWidth: 0.5,
              borderBottomWidth: 0.5,
              borderTopColor: Theme.colors.borderLight,
              borderRightColor: Theme.colors.borderLight,
              borderBottomColor: Theme.colors.borderLight,
              opacity: pressed ? 0.95 : 1,
            })}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: Theme.colors.primaryLight,
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: Theme.space.md,
              }}
            >
              <Ionicons name="sparkles" size={22} color={Theme.colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: Theme.font.base,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.text,
                  marginBottom: 2,
                }}
              >
                AI зөвлөгч
              </Text>
              <Text
                style={{
                  fontSize: Theme.font.sm,
                  color: Theme.colors.textSecondary,
                }}
              >
                Хоолны асуултаа асуу
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Theme.colors.textMuted} />
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.xl }}>
          <Text
            style={{
              fontSize: Theme.font.lg,
              fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
              marginBottom: Theme.space.md,
            }}
          >
            Үндсэн ангилал
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.space.sm }}>
            {CATEGORY_ITEMS.map((category) => (
              <Pressable
                key={category.id}
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/search',
                    params: { category: category.id },
                  })
                }
                accessibilityLabel={category.label}
                accessibilityRole="button"
                accessibilityHint={`${category.label} ангилалын жоруудыг харах`}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? Theme.colors.primaryLight : Theme.colors.surface,
                  borderRadius: Theme.radius.lg,
                  borderWidth: 0.5,
                  borderColor: Theme.colors.borderLight,
                  width: '23.5%',
                  aspectRatio: 1,
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 8,
                })}
              >
                <Text style={{ fontSize: 24, marginBottom: 4 }}>{category.emoji}</Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    fontSize: Theme.font.xs,
                    color: Theme.colors.text,
                    fontFamily: Theme.font.familyMedium,
                    textAlign: 'center',
                  }}
                >
                  {category.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {latestRecipes && latestRecipes.length > 0 ? (
          <View style={{ marginBottom: Theme.space.xl }}>
            <Text
              style={{
                fontSize: Theme.font.lg,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
                paddingHorizontal: Theme.space.xl,
                marginBottom: Theme.space.md,
              }}
            >
              Шинэ жорууд
            </Text>
            <FlatList
              horizontal
              data={latestRecipes}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: Theme.space.xl,
                gap: Theme.space.md,
              }}
              renderItem={({ item }) => <RecipeCardCompact recipe={item} />}
            />
          </View>
        ) : null}

        {discoverRecipes && discoverRecipes.length > 0 ? (
          <View style={{ marginBottom: Theme.space.xl }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: Theme.space.xl,
                marginBottom: Theme.space.md,
              }}
            >
              <View>
                <Text
                  style={{
                    fontSize: Theme.font.lg,
                    fontFamily: Theme.font.familyMedium,
                    color: Theme.colors.text,
                  }}
                >
                  Чамд тохирох
                </Text>
                <Text
                  style={{
                    fontSize: Theme.font.xs,
                    color: Theme.colors.textMuted,
                    marginTop: 2,
                  }}
                >
                  AI-аас санал болгож буй
                </Text>
              </View>
            </View>
            <FlatList
              horizontal
              data={discoverRecipes}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: Theme.space.xl,
                gap: Theme.space.md,
              }}
              renderItem={({ item }) => <RecipeCardCompact recipe={item} />}
            />
          </View>
        ) : null}

        <View style={{ height: Theme.space.xxxl }} />
      </ScrollView>
    </SafeAreaView>
  )
}
