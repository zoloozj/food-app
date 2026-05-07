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

type RecipesResponse = { recipes: Recipe[] }

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 11) return { greeting: 'Өглөөний мэнд', meal: 'breakfast', mealLabel: 'Өглөөний хоол' }
  if (hour < 17) return { greeting: 'Өдрийн мэнд', meal: 'lunch', mealLabel: 'Өдрийн хоол' }
  return { greeting: 'Оройн мэнд', meal: 'dinner', mealLabel: 'Оройн хоол' }
}

export default function HomeScreen() {
  const router = useRouter()
  const { greeting, meal, mealLabel } = getGreeting()
  const [refreshing, setRefreshing] = useState(false)

  const { data: profile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return null
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      return { ...data, email: user.email }
    },
  })

  const { data: todaysRecipes, isLoading, refetch } = useQuery({
    queryKey: ['todays-recipes', meal],
    queryFn: async () => {
      const res = await api.get<RecipesResponse>('/api/recipes', {
        params: { meal_type: meal, limit: 5 },
      })
      return res.data.recipes ?? []
    },
  })

  const { data: latestRecipes } = useQuery({
    queryKey: ['latest-recipes'],
    queryFn: async () => {
      const res = await api.get<RecipesResponse>('/api/recipes', {
        params: { limit: 6, sort: 'latest' },
      })
      return res.data.recipes ?? []
    },
  })

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }, [refetch])

  const initial = profile?.email?.[0]?.toUpperCase() ?? '?'

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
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
        {/* HEADER */}
        <View style={{
          paddingHorizontal: Theme.space.xl,
          paddingTop: Theme.space.md,
          paddingBottom: Theme.space.lg,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.textSecondary,
                fontFamily: Theme.font.family,
              }}>
                {greeting} 👋
              </Text>
              <Text style={{
                fontSize: Theme.font.xxl,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
                marginTop: 2,
                letterSpacing: -0.5,
              }}>
                Юу хоол хийе?
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: Theme.colors.primaryLight,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 16,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.primaryText,
              }}>
                {initial}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* TODAY'S SUGGESTIONS */}
        <View style={{ marginBottom: Theme.space.xl }}>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: Theme.space.xl,
            marginBottom: Theme.space.md,
          }}>
            <View>
              <Text style={{
                fontSize: Theme.font.lg,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
              }}>
                Өнөөдрийн санал
              </Text>
              <Text style={{
                fontSize: Theme.font.xs,
                color: Theme.colors.textMuted,
                marginTop: 2,
              }}>
                {mealLabel}
              </Text>
            </View>
            <Pressable onPress={() => router.push('/(tabs)/search')}>
              <Text style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.primary,
                fontFamily: Theme.font.familyMedium,
              }}>
                Бүгд →
              </Text>
            </Pressable>
          </View>

          {isLoading ? (
            <View style={{ alignItems: 'center', paddingVertical: 40 }}>
              <ActivityIndicator color={Theme.colors.primary} />
            </View>
          ) : (
            <FlatList
              horizontal
              data={todaysRecipes ?? []}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: Theme.space.xl,
                gap: Theme.space.md,
              }}
              renderItem={({ item }) => <RecipeCardCompact recipe={item} />}
              ListEmptyComponent={
                <Text style={{ color: Theme.colors.textMuted, paddingVertical: 40 }}>
                  Жор олдсонгүй
                </Text>
              }
            />
          )}
        </View>

        {/* AI ASSISTANT BANNER */}
        <View style={{ paddingHorizontal: Theme.space.xl, marginBottom: Theme.space.xl }}>
          <Pressable
            onPress={() => router.push('/chat')}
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
            <View style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: Theme.colors.primaryLight,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: Theme.space.md,
            }}>
              <Ionicons name="sparkles" size={22} color={Theme.colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: Theme.font.base,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
                marginBottom: 2,
              }}>
                AI зөвлөгч
              </Text>
              <Text style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.textSecondary,
              }}>
                Хоолны асуултаа асуу
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Theme.colors.textMuted} />
          </Pressable>
        </View>

        {/* LATEST RECIPES */}
        {latestRecipes && latestRecipes.length > 0 && (
          <View style={{ marginBottom: Theme.space.xl }}>
            <Text style={{
              fontSize: Theme.font.lg,
              fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
              paddingHorizontal: Theme.space.xl,
              marginBottom: Theme.space.md,
            }}>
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
        )}

        <View style={{ height: Theme.space.xxxl }} />
      </ScrollView>
    </SafeAreaView>
  )
}
