import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { LoginGate } from '@/components/LoginGate'
import { RecipeCardLarge } from '@/components/RecipeCardLarge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import api from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'
import type { Recipe } from '@/lib/types'

type BookmarkRecipe = Recipe & {
  bookmark_id?: string
  collection?: string
  notes?: string | null
  bookmarked_at?: string
}

type BookmarksResponse = {
  bookmarks?: BookmarkRecipe[]
}

export default function BookmarksScreen() {
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ['session'],
    queryFn: () => supabase.auth.getSession().then((r) => r.data.session),
    staleTime: Infinity,
  })

  const { data: bookmarks, isLoading, refetch } = useQuery({
    queryKey: ['bookmarks'],
    enabled: !!session,
    queryFn: async () => {
      const res = await api.get<BookmarksResponse>('/api/bookmarks')
      return res.data.bookmarks ?? []
    },
  })

  if (sessionLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg, justifyContent: 'center', alignItems: 'center' }} edges={['top']}>
        <ActivityIndicator color={Theme.colors.primary} />
      </SafeAreaView>
    )
  }
  if (!session) return <LoginGate subtitle="Дуртай жорыг хадгалахын тулд нэвтэрнэ үү" />

  async function onRefresh() {
    setRefreshing(true)
    try {
      await refetch()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      <View
        style={{
          paddingHorizontal: Theme.space.xl,
          paddingTop: Theme.space.md,
          paddingBottom: Theme.space.lg,
        }}
      >
        <Text
          style={{
            fontSize: Theme.font.xxl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
          }}
        >
          Дуртай жор
        </Text>
        {bookmarks && bookmarks.length > 0 ? (
          <Text
            style={{
              fontSize: Theme.font.sm,
              color: Theme.colors.textSecondary,
              marginTop: 4,
            }}
          >
            {bookmarks.length} жор хадгалсан
          </Text>
        ) : null}
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <ActivityIndicator color={Theme.colors.primary} />
          </View>
        ) : !bookmarks || bookmarks.length === 0 ? (
          <View
            style={{
              alignItems: 'center',
              paddingVertical: 80,
              paddingHorizontal: Theme.space.xl,
            }}
          >
            <Card
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: Theme.colors.primaryLight,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: Theme.space.lg,
              }}
              padding={0}
            >
              <Ionicons name="star-outline" size={36} color={Theme.colors.primary} />
            </Card>
            <Text
              style={{
                fontSize: Theme.font.lg,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
                marginBottom: 8,
              }}
            >
              Дуртай жор алга
            </Text>
            <Text
              style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.textSecondary,
                textAlign: 'center',
                marginBottom: Theme.space.xl,
                lineHeight: 22,
              }}
            >
              Жорын дэлгэрэнгүй цонхон дээрх од дарж{'\n'}дуртай жорыг хадгалж болно
            </Text>
            <Button
              title="Жор хайх"
              onPress={() => router.push('/(tabs)/search')}
              variant="primary"
              icon={<Ionicons name="search" size={18} color="#fff" />}
            />
          </View>
        ) : (
          <View style={{ paddingHorizontal: Theme.space.xl, gap: Theme.space.md }}>
            {bookmarks.map((recipe) => (
              <RecipeCardLarge key={recipe.bookmark_id ?? recipe.id} recipe={recipe} />
            ))}
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  )
}
