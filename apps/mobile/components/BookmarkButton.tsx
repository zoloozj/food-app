import { Ionicons } from '@expo/vector-icons'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Alert, Animated, Platform, Pressable, StyleSheet, ToastAndroid } from 'react-native'

import { hapticImpact } from '../lib/haptics'
import api from '../lib/api'

type Props = {
  recipeId: string
  size?: 'sm' | 'md' | 'lg'
}

function showToast(message: string) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT)
  } else if (Platform.OS !== 'web') {
    Alert.alert(message)
  }
}

type CheckResponse = { bookmarked_ids: string[] }

export function BookmarkButton({ recipeId, size = 'md' }: Props) {
  const [bookmarked, setBookmarked] = useState(false)
  const [loading, setLoading] = useState(true)
  const scale = useRef(new Animated.Value(1)).current
  const queryClient = useQueryClient()

  useEffect(() => {
    let cancelled = false
    api
      .get<CheckResponse>(`/api/bookmarks/check?recipe_ids=${recipeId}`)
      .then(({ data }) => {
        if (!cancelled) {
          setBookmarked(data.bookmarked_ids.includes(recipeId))
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [recipeId])

  function animatePop() {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.4, friction: 3, tension: 200, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }),
    ]).start()
  }

  async function toggle() {
    hapticImpact()
    animatePop()

    const newState = !bookmarked
    setBookmarked(newState)

    try {
      if (newState) {
        await api.post('/api/bookmarks', { recipe_id: recipeId })
        showToast('Дуртайд хадгалагдлаа ⭐')
      } else {
        await api.delete(`/api/bookmarks?recipe_id=${recipeId}`)
        showToast('Хасагдлаа')
      }
      void queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    } catch {
      setBookmarked(!newState)
      showToast('Алдаа гарлаа')
    }
  }

  const iconSize = size === 'lg' ? 28 : size === 'md' ? 24 : 20

  return (
    <Pressable
      disabled={loading}
      onPress={() => void toggle()}
      style={styles.btn}
      hitSlop={8}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={bookmarked ? 'star' : 'star-outline'}
          size={iconSize}
          color={bookmarked ? '#F97316' : '#9CA3AF'}
        />
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
