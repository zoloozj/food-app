import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { LoginGate } from '@/components/LoginGate'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import api from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'

const DAY_LABELS = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя']
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'] as const
type MealType = (typeof MEAL_TYPES)[number]

type PlannedMeal = {
  recipe_id?: string | null
  name_mn?: string | null
  calories?: number | null
  reason?: string | null
}

type PlanDay = {
  date: string
  breakfast?: PlannedMeal | null
  lunch?: PlannedMeal | null
  dinner?: PlannedMeal | null
  total_calories?: number | null
}

type ActiveMealPlan = {
  id: string
  name_mn?: string | null
  days: number
  plan?: PlanDay[] | null
  meals_completed?: number | null
  total_meals?: number | null
}

type ActiveMealPlanResponse = {
  active_plan: ActiveMealPlan | null
}

type MealPlanDetailResponse = {
  meal_plan: ActiveMealPlan
}

export default function MealPlanScreen() {
  const [selectedDay, setSelectedDay] = useState(0)
  const [showProModal, setShowProModal] = useState(false)

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ['session'],
    queryFn: () => supabase.auth.getSession().then((r) => r.data.session),
    staleTime: Infinity,
  })

  const { data: plan, isLoading } = useQuery({
    queryKey: ['active-meal-plan'],
    enabled: !!session,
    queryFn: async () => {
      const res = await api.get<ActiveMealPlanResponse>('/api/meal-plans')
      const activePlan = res.data.active_plan
      if (!activePlan) return null
      if (Array.isArray(activePlan.plan)) return activePlan

      const detailRes = await api.get<MealPlanDetailResponse>(`/api/meal-plans/${activePlan.id}`)
      return detailRes.data.meal_plan
    },
  })


  if (sessionLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg, justifyContent: 'center', alignItems: 'center' }} edges={['top']}>
        <ActivityIndicator color={Theme.colors.primary} />
      </SafeAreaView>
    )
  }
  if (!session) return <LoginGate subtitle="Хоолны дэглэм харахын тулд нэвтэрнэ үү" />

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View
          style={{
            paddingHorizontal: Theme.space.xl,
            paddingTop: Theme.space.md,
            paddingBottom: Theme.space.lg,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginBottom: 4,
            }}
          >
            <Text
              style={{
                fontSize: Theme.font.xxl,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
              }}
            >
              Хоолны дэглэм
            </Text>
            <Badge label="Pro" variant="accent" />
          </View>
          <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textSecondary }}>
            Зорилгод чинь тохирсон AI дэглэм
          </Text>
        </View>

        {isLoading ? (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <ActivityIndicator color={Theme.colors.primary} />
          </View>
        ) : !plan ? (
          <View style={{ paddingHorizontal: Theme.space.xl }}>
            <Card
              style={{
                padding: Theme.space.xl,
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: Theme.colors.primaryLight,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: Theme.space.lg,
                }}
              >
                <Ionicons name="calendar" size={36} color={Theme.colors.primary} />
              </View>
              <Text
                style={{
                  fontSize: Theme.font.lg,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.text,
                  marginBottom: 8,
                }}
              >
                Шинэ дэглэм үүсгэе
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
                AI зорилго, эрүүл мэндийн{'\n'}мэдээлэлд тохируулан гаргана
              </Text>

              <View style={{ width: '100%', gap: Theme.space.md }}>
                <Button
                  title="7 хоногийн дэглэм"
                  onPress={() => setShowProModal(true)}
                  variant="primary"
                  size="lg"
                  fullWidth
                />
                <Button
                  title="30 хоногийн дэглэм"
                  onPress={() => setShowProModal(true)}
                  variant="secondary"
                  size="lg"
                  fullWidth
                />
              </View>
            </Card>
          </View>
        ) : (
          <ActivePlanView
            plan={plan}
            selectedDay={selectedDay}
            onDayChange={setSelectedDay}
          />
        )}

        <View style={{ height: 60 }} />
      </ScrollView>

      <Modal transparent animationType="fade" visible={showProModal} onRequestClose={() => setShowProModal(false)}>
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: Theme.space.xl }}
          onPress={() => setShowProModal(false)}
          accessibilityLabel="Цонх хаах"
          accessibilityRole="button"
        >
          <Pressable
            style={{
              backgroundColor: '#fff',
              borderRadius: Theme.radius.xl,
              padding: Theme.space.xxl,
              width: '100%',
              alignItems: 'center',
              gap: Theme.space.md,
            }}
            onPress={() => {}}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                backgroundColor: Theme.colors.primaryLight,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: Theme.space.sm,
              }}
            >
              <Ionicons name="star" size={32} color={Theme.colors.primary} />
            </View>
            <Text style={{ fontSize: Theme.font.xl, fontFamily: Theme.font.familyMedium, color: Theme.colors.text }}>
              Pro төлөвлөгөө
            </Text>
            <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textSecondary, textAlign: 'center', lineHeight: 22 }}>
              7 болон 30 хоногийн AI дэглэм тун удахгүй нэмэгдэнэ.{'\n'}Түр хүлээнэ үү!
            </Text>
            <Pressable
              onPress={() => setShowProModal(false)}
              accessibilityLabel="Ойлголоо"
              accessibilityRole="button"
              style={({ pressed }) => ({
                marginTop: Theme.space.sm,
                backgroundColor: Theme.colors.primary,
                borderRadius: Theme.radius.lg,
                paddingHorizontal: Theme.space.xxl,
                paddingVertical: 12,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text style={{ color: '#fff', fontFamily: Theme.font.familyMedium, fontSize: Theme.font.base }}>
                Ойлголоо
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}

function ActivePlanView({
  plan,
  selectedDay,
  onDayChange,
}: {
  plan: ActiveMealPlan
  selectedDay: number
  onDayChange: (day: number) => void
}) {
  const router = useRouter()
  const days = plan.plan ?? []
  const currentDay = days[selectedDay]
  const completed = plan.meals_completed ?? 0
  const total = plan.total_meals ?? Math.max(days.length * MEAL_TYPES.length, 1)
  const progress = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0

  return (
    <View style={{ paddingHorizontal: Theme.space.xl }}>
      <View
        style={{
          backgroundColor: Theme.colors.primary,
          borderRadius: Theme.radius.lg,
          padding: Theme.space.lg,
          marginBottom: Theme.space.lg,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: Theme.space.md,
          }}
        >
          <View>
            <Text
              style={{
                color: 'rgba(255,255,255,0.85)',
                fontSize: Theme.font.xs,
                textTransform: 'uppercase',
              }}
            >
              {plan.days} хоногийн дэглэм
            </Text>
            <Text
              style={{
                color: '#fff',
                fontSize: Theme.font.xl,
                fontFamily: Theme.font.familyMedium,
                marginTop: 2,
              }}
            >
              {completed} / {total} хоол
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: Theme.font.xs }}>
              Үлдсэн
            </Text>
            <Text
              style={{
                color: '#fff',
                fontSize: Theme.font.xl,
                fontFamily: Theme.font.familyMedium,
                marginTop: 2,
              }}
            >
              {Math.max(plan.days - selectedDay, 0)}
            </Text>
          </View>
        </View>
        <View
          style={{
            height: 6,
            backgroundColor: 'rgba(255,255,255,0.25)',
            borderRadius: 3,
          }}
        >
          <View
            style={{
              height: '100%',
              width: `${progress}%` as `${number}%`,
              backgroundColor: '#fff',
              borderRadius: 3,
            }}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: Theme.space.sm, paddingBottom: Theme.space.md }}
      >
        {days.slice(0, 7).map((day, index) => {
          const date = new Date(day.date)
          const dayLabel = DAY_LABELS[date.getDay()] ?? `${index + 1}`
          const isActive = index === selectedDay

          return (
            <Pressable
              key={day.date}
              onPress={() => onDayChange(index)}
              accessibilityLabel={`${index + 1}-р өдөр, ${dayLabel}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={{
                width: 50,
                height: 64,
                borderRadius: Theme.radius.md,
                backgroundColor: isActive ? Theme.colors.primary : Theme.colors.surface,
                borderWidth: 0.5,
                borderColor: isActive ? Theme.colors.primary : Theme.colors.borderLight,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: Theme.font.xs,
                  color: isActive ? '#fff' : Theme.colors.textMuted,
                  marginBottom: 2,
                }}
              >
                {dayLabel}
              </Text>
              <Text
                style={{
                  fontSize: Theme.font.lg,
                  fontFamily: Theme.font.familyMedium,
                  color: isActive ? '#fff' : Theme.colors.text,
                }}
              >
                {index + 1}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      {currentDay ? (
        <View style={{ gap: Theme.space.md }}>
          {MEAL_TYPES.map((mealType) => {
            const meal = currentDay[mealType]
            const labels: Record<MealType, string> = {
              breakfast: 'Өглөөний хоол',
              lunch: 'Өдрийн хоол',
              dinner: 'Оройн хоол',
            }
            const icons: Record<MealType, keyof typeof Ionicons.glyphMap> = {
              breakfast: 'sunny-outline',
              lunch: 'restaurant-outline',
              dinner: 'moon-outline',
            }

            return (
              <Pressable
                key={mealType}
                onPress={() => {
                  if (meal?.recipe_id) router.push(`/recipe/${meal.recipe_id}`)
                }}
                accessibilityLabel={`${labels[mealType]}: ${meal?.name_mn ?? 'Жор байхгүй'}`}
                accessibilityRole="button"
                accessibilityHint={meal?.recipe_id ? 'Жорыг дэлгэрэнгүй харах' : undefined}
                style={({ pressed }) => ({
                  backgroundColor: Theme.colors.surface,
                  borderRadius: Theme.radius.lg,
                  borderWidth: 0.5,
                  borderColor: Theme.colors.borderLight,
                  padding: Theme.space.lg,
                  flexDirection: 'row',
                  alignItems: 'center',
                  opacity: pressed ? 0.95 : 1,
                })}
              >
                <View
                  style={{
                    width: 50,
                    height: 50,
                    borderRadius: Theme.radius.md,
                    backgroundColor: Theme.colors.primaryLight,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: Theme.space.md,
                  }}
                >
                  <Ionicons name={icons[mealType]} size={24} color={Theme.colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: Theme.font.xs,
                      color: Theme.colors.textMuted,
                      textTransform: 'uppercase',
                      marginBottom: 2,
                    }}
                  >
                    {labels[mealType]}
                  </Text>
                  <Text
                    style={{
                      fontSize: Theme.font.base,
                      fontFamily: Theme.font.familyMedium,
                      color: Theme.colors.text,
                    }}
                  >
                    {meal?.name_mn ?? 'Жор харах'}
                  </Text>
                  {meal?.calories ? (
                    <Text
                      style={{
                        fontSize: Theme.font.xs,
                        color: Theme.colors.textSecondary,
                        marginTop: 2,
                      }}
                    >
                      {meal.calories} ккал
                    </Text>
                  ) : currentDay.total_calories ? (
                    <Text
                      style={{
                        fontSize: Theme.font.xs,
                        color: Theme.colors.textSecondary,
                        marginTop: 2,
                      }}
                    >
                      Өдрийн нийт {currentDay.total_calories} ккал
                    </Text>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={20} color={Theme.colors.textMuted} />
              </Pressable>
            )
          })}
        </View>
      ) : (
        <Card style={{ alignItems: 'center', paddingVertical: Theme.space.xxl }}>
          <Text style={{ fontSize: Theme.font.base, color: Theme.colors.textSecondary }}>
            Энэ өдөр хоол төлөвлөгдөөгүй байна
          </Text>
        </Card>
      )}
    </View>
  )
}
