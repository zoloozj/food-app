import { Text, View } from 'react-native'

import { Theme } from '@/lib/theme'

interface Props {
  protein: number
  carbs: number
  fat: number
  calories?: number
}

export function MacroBar({ protein, carbs, fat, calories }: Props) {
  const items = [
    {
      label: 'Уураг',
      value: protein,
      unit: 'г',
      color: Theme.colors.protein,
      max: 50,
    },
    {
      label: 'Нүүрс ус',
      value: carbs,
      unit: 'г',
      color: Theme.colors.carbs,
      max: 100,
    },
    {
      label: 'Өөх тос',
      value: fat,
      unit: 'г',
      color: Theme.colors.fat,
      max: 30,
    },
  ]

  return (
    <View>
      {calories !== undefined && (
        <View style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          marginBottom: Theme.space.lg,
        }}>
          <Text style={{
            fontSize: Theme.font.xxl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
          }}>
            {Math.round(calories)}
          </Text>
          <Text style={{
            fontSize: Theme.font.sm,
            color: Theme.colors.textMuted,
            marginLeft: 4,
          }}>
            ккал
          </Text>
        </View>
      )}

      {items.map((item) => {
        const percent = Math.min(100, (item.value / item.max) * 100)
        return (
          <View key={item.label} style={{ marginBottom: Theme.space.md }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 6,
            }}>
              <Text style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.textSecondary,
                fontFamily: Theme.font.family,
              }}>
                {item.label}
              </Text>
              <Text style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.text,
                fontFamily: Theme.font.familyMedium,
              }}>
                {item.value}{item.unit}
              </Text>
            </View>
            <View style={{
              height: 6,
              backgroundColor: Theme.colors.borderLight,
              borderRadius: 3,
              overflow: 'hidden',
            }}>
              <View style={{
                height: '100%',
                width: `${percent}%`,
                backgroundColor: item.color,
                borderRadius: 3,
              }} />
            </View>
          </View>
        )
      })}
    </View>
  )
}
