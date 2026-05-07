import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'

import { Theme } from '@/lib/theme'

type TabIconProps = Readonly<{ color: string; focused: boolean }>

function HomeIcon({ color, focused }: TabIconProps) {
  return <Ionicons name={focused ? 'home' : 'home-outline'} size={22} color={color} />
}
function SearchIcon({ color, focused }: TabIconProps) {
  return <Ionicons name={focused ? 'search' : 'search-outline'} size={22} color={color} />
}
function BookmarksIcon({ color, focused }: TabIconProps) {
  return <Ionicons name={focused ? 'star' : 'star-outline'} size={22} color={color} />
}
function MealPlanIcon({ color, focused }: TabIconProps) {
  return <Ionicons name={focused ? 'calendar' : 'calendar-outline'} size={22} color={color} />
}
function ProfileIcon({ color, focused }: TabIconProps) {
  return <Ionicons name={focused ? 'person' : 'person-outline'} size={22} color={color} />
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Theme.colors.surface,
          borderTopColor: Theme.colors.borderLight,
          borderTopWidth: 0.5,
          height: 70,
          paddingTop: 8,
          paddingBottom: 12,
        },
        tabBarActiveTintColor: Theme.colors.primary,
        tabBarInactiveTintColor: Theme.colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontFamily: Theme.font.familyMedium,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Нүүр', tabBarIcon: HomeIcon }} />
      <Tabs.Screen name="search" options={{ title: 'Хайлт', tabBarIcon: SearchIcon }} />
      <Tabs.Screen name="bookmarks" options={{ title: 'Дуртай', tabBarIcon: BookmarksIcon }} />
      <Tabs.Screen name="meal-plan" options={{ title: 'Дэглэм', tabBarIcon: MealPlanIcon }} />
      <Tabs.Screen name="profile" options={{ title: 'Профайл', tabBarIcon: ProfileIcon }} />
      <Tabs.Screen name="fridge" options={{ href: null }} />
      <Tabs.Screen name="chat" options={{ href: null }} />
    </Tabs>
  )
}
