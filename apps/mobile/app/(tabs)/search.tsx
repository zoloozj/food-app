import { Ionicons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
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
import { Card } from '@/components/ui/Card'
import api from '@/lib/api'
import { Theme } from '@/lib/theme'
import type { SearchRecipeResult } from '@/hooks/useSemanticSearch'

const SUGGESTED_QUERIES = [
  'Хурдан өглөөний хоол',
  'Хүүхдэд тохирох амттай',
  'Илчлэг бага оройн хоол',
  'Уураг ихтэй фитнес',
  'Чихрийн шижинд тохирох',
  'Vegan ургамлын хоол',
  'Зуны хөнгөн салат',
  'Уламжлалт Монгол',
]

type SearchResponse = {
  recipes?: SearchRecipeResult[]
}

export default function SearchScreen() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [results, setResults] = useState<SearchRecipeResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)

  const { mutate, isPending, isError } = useMutation({
    mutationFn: async (q: string) => {
      const res = await api.post<SearchResponse>('/api/ai/search', {
        query: q,
        limit: 10,
      })
      return res.data.recipes ?? []
    },
    onSuccess: (data) => {
      setResults(data)
      setHasSearched(true)
    },
  })

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 500)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      mutate(debouncedQuery)
    }
  }, [debouncedQuery, mutate])

  function handleQueryChange(text: string) {
    setQuery(text)
    if (text.trim().length === 0) {
      setResults([])
      setHasSearched(false)
    }
  }

  function handleSuggestedTap(text: string) {
    setQuery(text)
    Keyboard.dismiss()
  }

  function clearQuery() {
    setQuery('')
    setDebouncedQuery('')
    setResults([])
    setHasSearched(false)
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: Theme.space.xl, paddingTop: Theme.space.md }}>
        <Text
          style={{
            fontSize: Theme.font.xxl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginBottom: 6,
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
          Жорын нэр мэдэхгүй ч хүссэнээ ол
        </Text>

        <Card
          padding={0}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: Theme.space.md,
            height: 48,
          }}
        >
          <Ionicons name="search-outline" size={20} color={Theme.colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={handleQueryChange}
            placeholder="Юу идэх хүсэж байна?"
            placeholderTextColor={Theme.colors.textMuted}
            style={{
              flex: 1,
              fontSize: Theme.font.base,
              color: Theme.colors.text,
              fontFamily: Theme.font.family,
              marginLeft: 10,
            }}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable onPress={clearQuery} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={Theme.colors.textMuted} />
            </Pressable>
          ) : null}
        </Card>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, marginTop: Theme.space.lg }}
      >
        {!hasSearched && !isPending ? (
          <View style={{ paddingHorizontal: Theme.space.xl }}>
            <Text
              style={{
                fontSize: Theme.font.xs,
                color: Theme.colors.textMuted,
                textTransform: 'uppercase',
                marginBottom: Theme.space.md,
              }}
            >
              Жишээ хайлт
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SUGGESTED_QUERIES.map((suggestion) => (
                <Pressable
                  key={suggestion}
                  onPress={() => handleSuggestedTap(suggestion)}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? Theme.colors.primaryLight : Theme.colors.surface,
                    borderRadius: Theme.radius.full,
                    paddingHorizontal: Theme.space.md,
                    paddingVertical: 8,
                    borderWidth: 0.5,
                    borderColor: Theme.colors.borderLight,
                  })}
                >
                  <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.text }}>
                    {suggestion}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {isPending ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <ActivityIndicator color={Theme.colors.primary} />
            <Text
              style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.textMuted,
                marginTop: 12,
              }}
            >
              AI шинжилж байна...
            </Text>
          </View>
        ) : null}

        {isError ? (
          <View style={{ paddingHorizontal: Theme.space.xl }}>
            <Card variant="outlined" style={{ backgroundColor: '#FEF2F2' }}>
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
              <Text style={{ fontSize: Theme.font.sm, color: '#991B1B' }}>
                Интернэт эсвэл серверийн холболтоо шалгаад дахин оролдоно уу.
              </Text>
            </Card>
          </View>
        ) : null}

        {hasSearched && !isPending ? (
          <View style={{ paddingHorizontal: Theme.space.xl }}>
            {results.length > 0 ? (
              <>
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    color: Theme.colors.textSecondary,
                    marginBottom: Theme.space.md,
                  }}
                >
                  {results.length} жор олдлоо
                </Text>
                <View style={{ gap: Theme.space.md }}>
                  {results.map((recipe) => (
                    <RecipeCardLarge key={recipe.id} recipe={recipe} />
                  ))}
                </View>
              </>
            ) : (
              <Card style={{ alignItems: 'center', paddingVertical: 48 }}>
                <Ionicons name="search-outline" size={40} color={Theme.colors.textMuted} />
                <Text
                  style={{
                    fontSize: Theme.font.base,
                    color: Theme.colors.text,
                    fontFamily: Theme.font.familyMedium,
                    marginTop: Theme.space.md,
                    marginBottom: 4,
                  }}
                >
                  Илрэц олдсонгүй
                </Text>
                <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textMuted }}>
                  Өөр үг хэрэглэж үзнэ үү
                </Text>
              </Card>
            )}
          </View>
        ) : null}

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  )
}
