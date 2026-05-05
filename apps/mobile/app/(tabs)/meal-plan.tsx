import { useState } from 'react'
import { ActivityIndicator, FlatList, ListRenderItem, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import api from '../../lib/api'
import { useAppStore } from '../../lib/store'
import { supabase } from '../../lib/supabase'
import type { MealPlan, MealPlanDay, UserProfile } from '../../lib/types'

type MealPlanResponse = {
  plan?: MealPlan
  error?: string
}

type UserContext = {
  age: number
  weightKg: number
  heightCm: number
  goal: string
  conditions: string[]
  allergies: string[]
  activityLevel: string
}

const dayNames = ['Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба', 'Ням']

function buildUserContext(profile: UserProfile | null): UserContext {
  return {
    age: profile?.age ?? 30,
    weightKg: profile?.weight_kg ?? 70,
    heightCm: profile?.height_cm ?? 170,
    goal: profile?.goal ?? 'maintain',
    conditions: profile?.conditions ?? [],
    allergies: profile?.allergies ?? [],
    activityLevel: profile?.activity_level ?? 'medium',
  }
}

function getMealName(meal: MealPlanDay['breakfast']) {
  const fallback = meal as unknown as { recipe_id?: string }
  return meal.name_mn ?? fallback.recipe_id ?? 'Жор сонгогдсон'
}

export default function MealPlanScreen() {
  const { mealPlan, setMealPlan, setUserProfile, userProfile } = useAppStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function generatePlan() {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setError('Нэвтрэх шаардлагатай')
        return
      }

      const { data: profileData } = await supabase.from('user_profiles').select('*').eq('id', user.id).single()
      const profile = profileData as UserProfile | null

      if (profile) {
        setUserProfile(profile)
      }

      const response = await api.post<MealPlanResponse>('/api/ai/meal-plan', {
        user: buildUserContext(profile ?? userProfile),
        days: 7,
      })

      if (response.data.error) {
        setError(response.data.error)
        return
      }

      if (response.data.plan) {
        setMealPlan(response.data.plan)
      }
    } catch {
      setError('Дэглэм үүсгэхэд алдаа гарлаа')
    } finally {
      setLoading(false)
    }
  }

  const renderDay: ListRenderItem<MealPlanDay> = ({ item, index }) => (
    <View style={styles.dayCard}>
      <View style={styles.dayHeader}>
        <Text style={styles.dayTitle}>{dayNames[index % dayNames.length]}</Text>
        <Text style={styles.calorieText}>{item.total_calories} ккал</Text>
      </View>
      <View style={styles.meals}>
        <Text style={styles.mealText}>Өглөө: {getMealName(item.breakfast)}</Text>
        <Text style={styles.mealText}>Өдөр: {getMealName(item.lunch)}</Text>
        <Text style={styles.mealText}>Орой: {getMealName(item.dinner)}</Text>
      </View>
    </View>
  )

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>7 хоногийн дэглэм</Text>
        <Pressable disabled={loading} onPress={generatePlan} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Дэглэм үүсгэх</Text>}
        </Pressable>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {!mealPlan ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🥗</Text>
          <Text style={styles.emptyTitle}>Дэглэм хараахан алга</Text>
          <Text style={styles.emptySubtitle}>Өөрийн мэдээлэл дээр тулгуурласан 7 хоногийн хоолны төлөвлөгөө үүсгээрэй.</Text>
          <Pressable disabled={loading} onPress={generatePlan} style={({ pressed }) => [styles.emptyButton, pressed && styles.buttonPressed]}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Дэглэм үүсгэх</Text>}
          </Pressable>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={styles.listContent}
          data={mealPlan}
          keyExtractor={(item, index) => `${item.date}-${index}`}
          renderItem={renderDay}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 18,
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  title: {
    flex: 1,
    fontSize: 27,
    fontWeight: '900',
    color: '#111827',
  },
  button: {
    minWidth: 132,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#F97316',
    paddingHorizontal: 16,
  },
  emptyButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#F97316',
    paddingHorizontal: 24,
  },
  buttonPressed: {
    opacity: 0.84,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  errorText: {
    marginBottom: 14,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    padding: 14,
    color: '#DC2626',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyIcon: {
    fontSize: 72,
  },
  emptyTitle: {
    marginTop: 20,
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
  },
  emptySubtitle: {
    marginTop: 10,
    marginBottom: 24,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    color: '#6B7280',
  },
  listContent: {
    gap: 14,
    paddingBottom: 28,
  },
  dayCard: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    padding: 18,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  calorieText: {
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 12,
    fontWeight: '800',
    color: '#EA580C',
  },
  meals: {
    marginTop: 16,
    gap: 9,
  },
  mealText: {
    fontSize: 15,
    color: '#374151',
  },
})
