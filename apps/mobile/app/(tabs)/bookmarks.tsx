import { Ionicons } from '@expo/vector-icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import {
  ActionSheetIOS,
  Alert,
  FlatList,
  ListRenderItem,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { RecipeCardLarge } from '../../components/RecipeCardLarge'
import api from '../../lib/api'
import type { Recipe } from '../../lib/types'

type BookmarkItem = Recipe & {
  bookmark_id: string
  collection: string
  notes: string | null
  bookmarked_at: string
}

type BookmarksResponse = { bookmarks: BookmarkItem[] }
type CollectionsResponse = { collections: { name: string; count: number }[] }

const COLLECTION_LABELS: Record<string, string> = {
  default: 'Хадгалсан',
}

function collectionLabel(name: string): string {
  return COLLECTION_LABELS[name] ?? name
}

function showToast(message: string) {
  if (Platform.OS === 'android') {
    const { ToastAndroid } = require('react-native') as typeof import('react-native')
    ToastAndroid.show(message, ToastAndroid.SHORT)
  } else if (Platform.OS !== 'web') {
    Alert.alert(message)
  }
}

export default function BookmarksScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeCollection, setActiveCollection] = useState<string | null>(null)
  const [sortAsc, setSortAsc] = useState(false)

  const collectionsQuery = useQuery({
    queryKey: ['bookmarks', 'collections'],
    queryFn: async () => {
      const { data } = await api.get<CollectionsResponse>('/api/bookmarks/collections')
      return data.collections
    },
  })

  const bookmarksQuery = useQuery({
    queryKey: ['bookmarks', activeCollection],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '50' })
      if (activeCollection) params.set('collection', activeCollection)
      const { data } = await api.get<BookmarksResponse>(`/api/bookmarks?${params.toString()}`)
      return data.bookmarks
    },
  })

  const bookmarks = (bookmarksQuery.data ?? []).slice().sort((a, b) => {
    const diff = new Date(a.bookmarked_at).getTime() - new Date(b.bookmarked_at).getTime()
    return sortAsc ? diff : -diff
  })

  const totalCount = bookmarks.length
  const isLoading = bookmarksQuery.isLoading

  async function refresh() {
    await Promise.all([bookmarksQuery.refetch(), collectionsQuery.refetch()])
  }

  async function removeBookmark(recipeId: string) {
    await api.delete(`/api/bookmarks?recipe_id=${recipeId}`)
    void queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    showToast('Хасагдлаа')
  }

  function onLongPress(item: BookmarkItem) {
    const options = ['Collection солих', 'Устгах', 'Болих']
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, destructiveButtonIndex: 1, cancelButtonIndex: 2 },
        (index) => {
          if (index === 1) void removeBookmark(item.id)
        },
      )
    } else {
      Alert.alert('Үйлдэл', item.name_mn, [
        { text: 'Устгах', style: 'destructive', onPress: () => void removeBookmark(item.id) },
        { text: 'Болих', style: 'cancel' },
      ])
    }
  }

  const renderItem = useCallback<ListRenderItem<BookmarkItem>>(
    ({ item }) => (
      <RecipeCardLarge
        recipe={item}
        onPress={() => router.push(`/recipe/${item.id}`)}
        onLongPress={() => onLongPress(item)}
      />
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [router],
  )

  const keyExtractor = useCallback((item: BookmarkItem) => item.bookmark_id, [])

  const collections = collectionsQuery.data ?? []

  if (!isLoading && bookmarks.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Дуртай жор ⭐</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📖</Text>
          <Text style={styles.emptyTitle}>Дуртай жор алга</Text>
          <Text style={styles.emptyDesc}>
            Жорын дэлгэрэнгүй цонхон дээрх ⭐ дарж хадгал
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/search')} style={styles.searchBtn}>
            <Text style={styles.searchBtnText}>Жор хайх</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Дуртай жор ⭐</Text>
        <Text style={styles.subtitle}>{totalCount} жор хадгалсан</Text>
      </View>

      {collections.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.collectionsScroll}
          contentContainerStyle={styles.collectionsContent}
        >
          <Pressable
            onPress={() => setActiveCollection(null)}
            style={[styles.collectionTab, activeCollection === null && styles.collectionTabActive]}
          >
            <Text
              style={[
                styles.collectionTabText,
                activeCollection === null && styles.collectionTabTextActive,
              ]}
            >
              Бүгд
            </Text>
          </Pressable>
          {collections.map((col) => (
            <Pressable
              key={col.name}
              onPress={() => setActiveCollection(col.name)}
              style={[
                styles.collectionTab,
                activeCollection === col.name && styles.collectionTabActive,
              ]}
            >
              <Text
                style={[
                  styles.collectionTabText,
                  activeCollection === col.name && styles.collectionTabTextActive,
                ]}
              >
                {collectionLabel(col.name)}
              </Text>
              <Text
                style={[
                  styles.collectionCount,
                  activeCollection === col.name && styles.collectionCountActive,
                ]}
              >
                {col.count}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.filterRow}>
        <Pressable
          onPress={() => setSortAsc((v) => !v)}
          style={styles.sortBtn}
        >
          <Ionicons
            name={sortAsc ? 'arrow-up-outline' : 'arrow-down-outline'}
            size={16}
            color="#6B7280"
          />
          <Text style={styles.sortBtnText}>
            {sortAsc ? 'Хуучин → шинэ' : 'Шинэ → хуучин'}
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={bookmarks}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl onRefresh={refresh} refreshing={bookmarksQuery.isRefetching} tintColor="#F97316" />
        }
        ListEmptyComponent={
          isLoading ? null : (
            <View style={styles.collectionEmpty}>
              <Text style={styles.collectionEmptyText}>Энэ collection-д жор алга</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7ED',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  collectionsScroll: {
    flexGrow: 0,
  },
  collectionsContent: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  collectionTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  collectionTabActive: {
    borderColor: '#F97316',
    backgroundColor: '#FFF7ED',
  },
  collectionTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  collectionTabTextActive: {
    color: '#F97316',
  },
  collectionCount: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9CA3AF',
  },
  collectionCountActive: {
    color: '#F97316',
  },
  filterRow: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sortBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 12,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  emptyEmoji: {
    fontSize: 64,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
  },
  emptyDesc: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 22,
    color: '#6B7280',
  },
  searchBtn: {
    marginTop: 8,
    borderRadius: 16,
    backgroundColor: '#F97316',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  searchBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  collectionEmpty: {
    padding: 24,
    alignItems: 'center',
  },
  collectionEmptyText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
})
