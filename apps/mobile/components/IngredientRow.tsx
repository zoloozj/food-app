import * as Haptics from 'expo-haptics'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { formatAmount } from '../lib/image-utils'
import type { RecipeIngredient } from '../lib/types'

type IngredientRowProps = {
  ingredient: RecipeIngredient & { ingredient_name: string }
  multiplier: number
  isChecked: boolean
  onToggle: () => void
}

export function IngredientRow({ ingredient, multiplier, isChecked, onToggle }: IngredientRowProps) {
  async function handlePress() {
    await Haptics.selectionAsync()
    onToggle()
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.row, isChecked && styles.rowChecked, pressed && styles.pressed]}
    >
      <View style={isChecked ? styles.checkboxChecked : styles.checkbox}>
        {isChecked ? <Text style={styles.checkmark}>✓</Text> : null}
      </View>

      <Text style={[styles.amount, isChecked && styles.textChecked]}>
        {formatAmount(ingredient.amount, multiplier)}
      </Text>
      <Text style={[styles.unit, isChecked && styles.textChecked]}>{ingredient.unit}</Text>

      <View style={styles.nameContainer}>
        <Text numberOfLines={1} style={[styles.name, isChecked && styles.textChecked]}>
          {ingredient.ingredient_name}
        </Text>
        {ingredient.notes_mn ? <Text style={styles.notes}>({ingredient.notes_mn})</Text> : null}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 11,
  },
  rowChecked: {
    opacity: 0.58,
  },
  pressed: {
    opacity: 0.8,
  },
  checkbox: {
    width: 23,
    height: 23,
    flexShrink: 0,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    width: 23,
    height: 23,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    backgroundColor: '#F97316',
  },
  checkmark: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  amount: {
    width: 60,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '900',
    color: '#111827',
  },
  unit: {
    width: 36,
    fontSize: 13,
    color: '#9CA3AF',
  },
  nameContainer: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  notes: {
    marginTop: 2,
    fontSize: 12,
    fontStyle: 'italic',
    color: '#9CA3AF',
  },
  textChecked: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
})
