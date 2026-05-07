import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import CreateMealPlanModal from '../../components/CreateMealPlanModal'
import api from '../../lib/api'
import { useAppStore } from '../../lib/store'
import { supabase } from '../../lib/supabase'
import type { DBMealPlan, StoredPlanDay, StoredPlannedMeal, UserProfile } from '../../lib/types'

const DAY_NAMES = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба']
const MEAL_LABELS: Record<'breakfast' | 'lunch' | 'dinner', string> = {
  breakfast: 'Өглөө',
  lunch: 'Өдөр',
  dinner: 'Орой',
}
type TabKey = 'today' | 'week' | 'all'

function todayStr(): string {
  return new Date().toISOString().slice(0, 10)
}

function dayLabel(dateStr: string): string {
  const d = new Date(dateStr)
  const today = todayStr()
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (dateStr === today) return 'Өнөөдөр'
  if (dateStr === tomorrow.toISOString().slice(0, 10)) return 'Маргааш'
  return DAY_NAMES[d.getDay()] ?? dateStr
}

function daysLeft(expiresAt: string): number {
  const diff = new Date(expiresAt).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

type MealCompletionKey = `${string}:${string}` // date:mealType

// ─── Sub-components ─────────────────────────────────────────────────────────────

function ProgressBar({ completed, total }: { completed: number; total: number }) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0
  return (
    <View style={styles.progressWrapper}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%` as `${number}%` }]} />
      </View>
      <Text style={styles.progressText}>
        {completed}/{total} хоол ({pct}%)
      </Text>
    </View>
  )
}

function MealCard({
  meal,
  mealType,
  date,
  completed,
  onComplete,
  planId,
}: {
  meal: StoredPlannedMeal
  mealType: 'breakfast' | 'lunch' | 'dinner'
  date: string
  completed: boolean
  onComplete: (planId: string, recipeId: string, date: string, mealType: string) => Promise<void>
  planId: string
}) {
  const [loading, setLoading] = useState(false)

  async function handleComplete() {
    setLoading(true)
    await onComplete(planId, meal.recipe_id, date, mealType)
    setLoading(false)
  }

  return (
    <View style={[styles.mealCard, completed && styles.mealCardDone]}>
      <View style={styles.mealCardHeader}>
        <View style={styles.mealTypeBadge}>
          <Text style={styles.mealTypeText}>{MEAL_LABELS[mealType]}</Text>
        </View>
        {completed && <Text style={styles.completedCheck}>✓ Идсэн</Text>}
      </View>
      <Text style={styles.mealName}>{meal.name_mn ?? meal.recipe_id}</Text>
      {meal.reason ? <Text style={styles.mealReason}>{meal.reason}</Text> : null}
      {!completed && (
        <Pressable
          disabled={loading}
          onPress={handleComplete}
          style={({ pressed }) => [styles.eatButton, pressed && styles.pressed]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.eatButtonText}>Идлээ ✓</Text>
          )}
        </Pressable>
      )}
    </View>
  )
}

function TodayTab({
  plan,
  completedKeys,
  onComplete,
}: {
  plan: DBMealPlan
  completedKeys: Set<MealCompletionKey>
  onComplete: (planId: string, recipeId: string, date: string, mealType: string) => Promise<void>
}) {
  const today = todayStr()
  const todayPlan = plan.plan.find((d) => d.date === today)

  if (!todayPlan) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>📅</Text>
        <Text style={styles.emptyTitle}>Өнөөдрийн дэглэм алга</Text>
        <Text style={styles.emptySubtitle}>Дэглэм эхлэх хүртэл хүлээнэ үү.</Text>
      </View>
    )
  }

  return (
    <View style={styles.tabContent}>
      {(['breakfast', 'lunch', 'dinner'] as const).map((mealType) => (
        <MealCard
          completed={completedKeys.has(`${today}:${mealType}`)}
          date={today}
          key={mealType}
          meal={todayPlan[mealType]}
          mealType={mealType}
          onComplete={onComplete}
          planId={plan.id}
        />
      ))}
    </View>
  )
}

function WeekTab({ plan }: { plan: DBMealPlan }) {
  const weekDays = plan.plan.slice(0, 7)
  return (
    <View style={styles.tabContent}>
      {weekDays.map((day) => (
        <View key={day.date} style={styles.weekDayCard}>
          <Text style={styles.weekDayLabel}>{dayLabel(day.date)}</Text>
          <View style={styles.weekMeals}>
            {(['breakfast', 'lunch', 'dinner'] as const).map((mealType) => (
              <Text key={mealType} numberOfLines={1} style={styles.weekMealText}>
                {MEAL_LABELS[mealType]}: {day[mealType].name_mn ?? '—'}
              </Text>
            ))}
          </View>
          <View style={styles.calorieBadge}>
            <Text style={styles.calorieText}>{day.total_calories} ккал</Text>
          </View>
        </View>
      ))}
    </View>
  )
}

function AllTab({ plan, completedKeys }: { plan: DBMealPlan; completedKeys: Set<MealCompletionKey> }) {
  return (
    <View style={styles.tabContent}>
      {plan.plan.map((day) => {
        const doneCount = (['breakfast', 'lunch', 'dinner'] as const).filter((m) =>
          completedKeys.has(`${day.date}:${m}`),
        ).length
        const allDone = doneCount === 3
        return (
          <View key={day.date} style={[styles.allDayRow, allDone && styles.allDayRowDone]}>
            <View style={styles.allDayLeft}>
              <Text style={styles.allDayLabel}>{dayLabel(day.date)}</Text>
              <Text style={styles.allDayDate}>{day.date}</Text>
            </View>
            <View style={styles.allDayStatus}>
              {allDone ? (
                <Text style={styles.allDoneText}>✓ Дууссан</Text>
              ) : (
                <Text style={styles.allPendingText}>{doneCount}/3</Text>
              )}
              <Text style={styles.allCalories}>{day.total_calories} ккал</Text>
            </View>
          </View>
        )
      })}
    </View>
  )
}

// ─── Main screen ────────────────────────────────────────────────────────────────

type GenerateResponse = {
  meal_plan?: DBMealPlan
  error?: string
}

const USER_PROFILE_SELECT =
  'id,age,weight_kg,height_cm,goal,conditions,allergies,activity_level,subscription_tier,food_style,skill_level,household_size,onboarded_at'

function buildUserContext(profile: UserProfile | null) {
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

export default function MealPlanScreen() {
  const { userProfile, setUserProfile } = useAppStore()
  const [activePlan, setActivePlan] = useState<DBMealPlan | null>(null)
  const [completedKeys, setCompletedKeys] = useState<Set<MealCompletionKey>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<TabKey>('today')
  const [showCreateModal, setShowCreateModal] = useState(false)

  const loadActivePlan = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get<{ active_plan: DBMealPlan | null }>('/api/meal-plans')
      const plan = response.data.active_plan
      setActivePlan(plan)

      if (plan) {
        await loadCompletedLogs(plan.id)
      }
    } catch {
      setError('Дэглэм татахад алдаа гарлаа')
    } finally {
      setLoading(false)
    }
  }, [])

  async function loadCompletedLogs(planId: string) {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const user = session?.user
    if (!user) return

    const { data } = await supabase
      .from('meal_plan_logs')
      .select('scheduled_date, meal_type')
      .eq('meal_plan_id', planId)
      .eq('user_id', user.id)
      .eq('is_completed', true)

    if (data) {
      const keys = new Set<MealCompletionKey>(
        data.map((r) => `${r.scheduled_date}:${r.meal_type}` as MealCompletionKey),
      )
      setCompletedKeys(keys)
    }
  }

  useEffect(() => {
    void loadActivePlan()
  }, [loadActivePlan])

  async function handleGenerate(days: 7 | 30) {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const user = session?.user
    if (!user) throw new Error('Нэвтрэх шаардлагатай')

    const { data: profileData } = await supabase
      .from('user_profiles')
      .select(USER_PROFILE_SELECT)
      .eq('id', user.id)
      .single()

    const profile = profileData as UserProfile | null
    if (profile) setUserProfile(profile)

    const response = await api.post<GenerateResponse>('/api/ai/meal-plan', {
      user: buildUserContext(profile ?? userProfile),
      days,
    })

    if (response.data.error) throw new Error(response.data.error)
    if (response.data.meal_plan) {
      setActivePlan(response.data.meal_plan)
      await loadCompletedLogs(response.data.meal_plan.id)
    }
  }

  const handleComplete = useCallback(async (planId: string, recipeId: string, date: string, mealType: string) => {
    try {
      await api.post(`/api/meal-plans/${planId}/complete`, {
        recipe_id: recipeId,
        scheduled_date: date,
        meal_type: mealType,
      })
      const key = `${date}:${mealType}` as MealCompletionKey
      setCompletedKeys((prev) => new Set([...prev, key]))
      setActivePlan((prev) =>
        prev ? { ...prev, meals_completed: Math.min(prev.meals_completed + 1, prev.total_meals) } : prev,
      )
    } catch {
      // failure is silent — UI stays unchanged so user can retry
    }
  }, [])

  // ── Render helpers ────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator color="#F97316" size="large" />
          <Text style={styles.loadingText}>Дэглэм татаж байна...</Text>
        </View>
      </SafeAreaView>
    )
  }

  if (!activePlan) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🥗</Text>
          <Text style={styles.emptyTitle}>Дэглэм байхгүй байна</Text>
          <Text style={styles.emptySubtitle}>
            Өөрийн зорилго, эрүүл мэнд дээр тулгуурласан хоолны дэглэм үүсгэнэ үү.
          </Text>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <Pressable
            onPress={() => setShowCreateModal(true)}
            style={({ pressed }) => [styles.ctaButton, pressed && styles.pressed]}
          >
            <Text style={styles.ctaButtonText}>Шинэ дэглэм үүсгэх</Text>
          </Pressable>
        </View>

        <CreateMealPlanModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => void loadActivePlan()}
          onGenerate={handleGenerate}
          visible={showCreateModal}
        />
      </SafeAreaView>
    )
  }

  const remaining = daysLeft(activePlan.expires_at)

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Plan header */}
        <View style={styles.planHeader}>
          <View style={styles.planHeaderTop}>
            <View style={styles.planHeaderText}>
              <Text style={styles.planName}>{activePlan.name_mn}</Text>
              <Text style={styles.planMeta}>
                {activePlan.days} хоног · {remaining} хоног үлдлээ
              </Text>
            </View>
            <Pressable
              onPress={() => setShowCreateModal(true)}
              style={({ pressed }) => [styles.newPlanBtn, pressed && styles.pressed]}
            >
              <Text style={styles.newPlanBtnText}>+</Text>
            </Pressable>
          </View>
          <ProgressBar completed={activePlan.meals_completed} total={activePlan.total_meals} />
        </View>

        {/* Tab bar */}
        <View style={styles.tabBar}>
          {([
            { key: 'today', label: 'Өнөөдөр' },
            { key: 'week', label: 'Долоо хоног' },
            { key: 'all', label: 'Бүгд' },
          ] as { key: TabKey; label: string }[]).map(({ key, label }) => (
            <Pressable
              key={key}
              onPress={() => setActiveTab(key)}
              style={[styles.tabBtn, activeTab === key && styles.tabBtnActive]}
            >
              <Text style={[styles.tabLabel, activeTab === key && styles.tabLabelActive]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Tab content */}
        {activeTab === 'today' && (
          <TodayTab
            completedKeys={completedKeys}
            onComplete={handleComplete}
            plan={activePlan}
          />
        )}
        {activeTab === 'week' && <WeekTab plan={activePlan} />}
        {activeTab === 'all' && <AllTab completedKeys={completedKeys} plan={activePlan} />}
      </ScrollView>

      <CreateMealPlanModal
        onClose={() => setShowCreateModal(false)}
        onCreated={() => void loadActivePlan()}
        onGenerate={handleGenerate}
        visible={showCreateModal}
      />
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
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 15,
    color: '#6B7280',
  },
  // ── Plan header ──────────────────────────────────────────────────────────────
  planHeader: {
    paddingTop: 18,
    paddingBottom: 16,
  },
  planHeaderTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  planHeaderText: {
    flex: 1,
    marginRight: 12,
  },
  planName: {
    fontSize: 26,
    fontWeight: '900',
    color: '#111827',
  },
  planMeta: {
    marginTop: 4,
    fontSize: 13,
    color: '#6B7280',
  },
  newPlanBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newPlanBtnText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 26,
  },
  // ── Progress ─────────────────────────────────────────────────────────────────
  progressWrapper: {
    gap: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#F97316',
  },
  progressText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  // ── Tabs ─────────────────────────────────────────────────────────────────────
  tabBar: {
    flexDirection: 'row',
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    padding: 4,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  tabLabelActive: {
    color: '#F97316',
  },
  // ── Tab content container ────────────────────────────────────────────────────
  tabContent: {
    gap: 12,
  },
  // ── Today — meal cards ───────────────────────────────────────────────────────
  mealCard: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    padding: 18,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  mealCardDone: {
    opacity: 0.75,
  },
  mealCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  mealTypeBadge: {
    borderRadius: 8,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  mealTypeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EA580C',
  },
  completedCheck: {
    fontSize: 13,
    fontWeight: '700',
    color: '#16A34A',
  },
  mealName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  mealReason: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  eatButton: {
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eatButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  // ── Week tab ─────────────────────────────────────────────────────────────────
  weekDayCard: {
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    padding: 16,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  weekDayLabel: {
    fontSize: 16,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 8,
  },
  weekMeals: {
    gap: 4,
    marginBottom: 10,
  },
  weekMealText: {
    fontSize: 13,
    color: '#374151',
  },
  calorieBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  calorieText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EA580C',
  },
  // ── All tab ──────────────────────────────────────────────────────────────────
  allDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 14,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  allDayRowDone: {
    backgroundColor: '#F0FDF4',
  },
  allDayLeft: {
    gap: 2,
  },
  allDayLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  allDayDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  allDayStatus: {
    alignItems: 'flex-end',
    gap: 4,
  },
  allDoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#16A34A',
  },
  allPendingText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  allCalories: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  // ── Empty / error states ─────────────────────────────────────────────────────
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 72,
  },
  emptyTitle: {
    marginTop: 20,
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
  },
  emptySubtitle: {
    marginTop: 10,
    marginBottom: 28,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    color: '#6B7280',
  },
  errorText: {
    marginBottom: 16,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    padding: 12,
    color: '#DC2626',
    fontSize: 13,
    textAlign: 'center',
  },
  ctaButton: {
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F97316',
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.84,
  },
})
