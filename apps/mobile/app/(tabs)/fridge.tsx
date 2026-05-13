import { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import UpgradeModal from '../../components/UpgradeModal'
import api from '../../lib/api'
import { useAppStore } from '../../lib/store'
import { supabase } from '../../lib/supabase'
import type { Recipe } from '../../lib/types'

const QUICK_INGREDIENTS = [
  'Үхрийн мах',
  'Гурил',
  'Сонгино',
  'Өндөг',
  'Тос',
  'Төмс',
  'Лооль',
  'Цагаан будаа',
]

type AiSuggestion = {
  name: string
  instructions: string
  why_works: string
}

type FridgeResponse = {
  matched_recipes: Recipe[]
  ai_suggestions: AiSuggestion[]
  match_quality: 'high' | 'medium' | 'low'
  error?: string
}

export default function FridgeScreen() {
  const { userProfile } = useAppStore()
  const [inputText, setInputText] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<FridgeResponse | null>(null)
  const [showUpgrade, setShowUpgrade] = useState(false)

  function addIngredient(name: string) {
    const trimmed = name.trim()
    if (trimmed && !selected.includes(trimmed)) {
      setSelected((prev) => [...prev, trimmed])
    }
    setInputText('')
  }

  function removeIngredient(name: string) {
    setSelected((prev) => prev.filter((i) => i !== name))
  }

  function handleInputSubmit() {
    if (inputText.trim()) addIngredient(inputText)
  }

  async function handleSearch() {
    if (selected.length === 0) return

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user

      if (!user) {
        setError('Нэвтрэх шаардлагатай')
        return
      }

      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('subscription_tier, allergies')
        .eq('id', user.id)
        .single()

      const profile = profileData as { subscription_tier: string; allergies: string[] } | null

      if (profile?.subscription_tier !== 'pro') {
        setShowUpgrade(true)
        return
      }

      const response = await api.post<FridgeResponse>('/api/ai/fridge', {
        ingredients: selected,
        user: {
          allergies: profile?.allergies ?? userProfile?.allergies ?? [],
        },
      })

      if (response.data.error) {
        setError(response.data.error)
      } else {
        setResult(response.data)
      }
    } catch {
      setError('Хайхад алдаа гарлаа. Дахин оролдоно уу.')
    } finally {
      setLoading(false)
    }
  }

  const hasResults =
    result && (result.matched_recipes.length > 0 || result.ai_suggestions.length > 0)

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Хөргөгчний горим</Text>
            <Text style={styles.subtitle}>Байгаа орцоо бичээд жор хайя</Text>
          </View>
          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        </View>

        {/* Text input + add button */}
        <View style={styles.inputRow}>
          <TextInput
            onChangeText={setInputText}
            onSubmitEditing={handleInputSubmit}
            placeholder="Орц хайх..."
            placeholderTextColor="#9CA3AF"
            returnKeyType="done"
            style={styles.input}
            value={inputText}
            accessibilityLabel="Орц оруулах"
            accessibilityHint="Орц нэмэхийн тулд нэрийг оруулаад нэмэх товч дарна уу"
          />
          <Pressable
            onPress={handleInputSubmit}
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            accessibilityLabel="Орц нэмэх"
            accessibilityRole="button"
            accessibilityHint="Оруулсан орцыг жагсаалтад нэмнэ"
          >
            <Text style={styles.addButtonText}>+</Text>
          </Pressable>
        </View>

        {/* Quick-pick ingredient chips */}
        <View style={styles.chipRow}>
          {QUICK_INGREDIENTS.filter((i) => !selected.includes(i)).map((name) => (
            <Pressable
              key={name}
              onPress={() => addIngredient(name)}
              style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
              accessibilityLabel={`${name} нэмэх`}
              accessibilityRole="button"
            >
              <Text style={styles.chipText}>{name}</Text>
            </Pressable>
          ))}
        </View>

        {/* Selected ingredients */}
        {selected.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Сонгосон орцууд:</Text>
            <View style={styles.chipRow}>
              {selected.map((name) => (
                <Pressable
                  key={name}
                  onPress={() => removeIngredient(name)}
                  style={styles.selectedChip}
                  accessibilityLabel={`${name} хасах`}
                  accessibilityRole="button"
                  accessibilityHint="Жагсаалтаас орцыг хасна"
                >
                  <Text style={styles.selectedChipText}>{name}</Text>
                  <Text style={styles.removeIcon}> ✕</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Error */}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {/* Results */}
        {result && (
          <View style={styles.section}>
            {result.matched_recipes.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>DB-аас олдсон жор</Text>
                {result.matched_recipes.map((recipe) => (
                  <View key={recipe.id} style={styles.recipeCard}>
                    <Text style={styles.recipeName}>{recipe.name_mn}</Text>
                    <View style={styles.recipeMeta}>
                      <View style={styles.metaBadge}>
                        <Text style={styles.metaText}>{recipe.calories} ккал</Text>
                      </View>
                      <View style={styles.metaBadge}>
                        <Text style={styles.metaText}>{recipe.prep_minutes} мин</Text>
                      </View>
                    </View>
                    {recipe.description_mn ? (
                      <Text numberOfLines={2} style={styles.recipeDesc}>
                        {recipe.description_mn}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </>
            )}

            {result.ai_suggestions.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>AI санал</Text>
                {result.ai_suggestions.map((s, idx) => (
                  <View key={idx} style={[styles.recipeCard, styles.aiCard]}>
                    <View style={styles.aiLabel}>
                      <Text style={styles.aiLabelText}>✨ AI</Text>
                    </View>
                    <Text style={styles.recipeName}>{s.name}</Text>
                    <Text style={styles.recipeDesc}>{s.why_works}</Text>
                    <Text style={styles.instructions}>{s.instructions}</Text>
                  </View>
                ))}
              </>
            )}

            {!hasResults && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🥢</Text>
                <Text style={styles.emptyTitle}>Тохирох жор алга</Text>
                <Text style={styles.emptySubtitle}>
                  Энэ орцуудаар тохирох жор олдсонгүй. Орц нэмж үзнэ үү.
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Sticky search button */}
      <View style={styles.footer}>
        <Pressable
          disabled={selected.length === 0 || loading}
          onPress={handleSearch}
          style={({ pressed }) => [
            styles.searchButton,
            (selected.length === 0 || loading) && styles.searchButtonDisabled,
            pressed && styles.pressed,
          ]}
          accessibilityLabel={selected.length === 0 ? 'Орц сонгоно уу' : `${selected.length} орцоор жор хайх`}
          accessibilityRole="button"
          accessibilityState={{ disabled: selected.length === 0 || loading, busy: loading }}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.searchButtonText}>
              {selected.length === 0 ? 'Орц сонгоно уу' : 'Хайх'}
            </Text>
          )}
        </Pressable>
      </View>

      <UpgradeModal onClose={() => setShowUpgrade(false)} visible={showUpgrade} />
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
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 18,
  },
  headerText: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 27,
    fontWeight: '900',
    color: '#111827',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: '#6B7280',
  },
  proBadge: {
    borderRadius: 8,
    backgroundColor: '#F97316',
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  proBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#111827',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 28,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#FB923C',
  },
  selectedChipText: {
    fontSize: 13,
    color: '#EA580C',
    fontWeight: '700',
  },
  removeIcon: {
    fontSize: 11,
    color: '#EA580C',
    fontWeight: '900',
  },
  section: {
    marginTop: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 12,
    marginTop: 8,
  },
  errorText: {
    marginTop: 14,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    padding: 14,
    color: '#DC2626',
    fontSize: 14,
  },
  recipeCard: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    padding: 18,
    marginBottom: 12,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  aiCard: {
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
  },
  aiLabel: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 8,
  },
  aiLabelText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  recipeName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  recipeMeta: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  metaBadge: {
    borderRadius: 999,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EA580C',
  },
  recipeDesc: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 4,
  },
  instructions: {
    marginTop: 8,
    fontSize: 13,
    color: '#374151',
    lineHeight: 21,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 56,
  },
  emptyTitle: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
  },
  emptySubtitle: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 22,
    color: '#6B7280',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 12,
    backgroundColor: '#FFF7ED',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  searchButton: {
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  searchButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.84,
  },
})
