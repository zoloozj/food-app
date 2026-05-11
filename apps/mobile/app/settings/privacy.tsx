import { Linking, ScrollView, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Theme } from '@/lib/theme'

export default function PrivacyScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: Theme.space.xl }}>
        <Text
          style={{
            fontSize: Theme.font.xl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginBottom: Theme.space.lg,
          }}
        >
          Нууцлалын бодлого
        </Text>

        <Text
          style={{
            fontSize: Theme.font.base,
            color: Theme.colors.textSecondary,
            lineHeight: 24,
            marginBottom: Theme.space.lg,
          }}
        >
          Энэ апп нь дараах өгөгдлийг цуглуулна:
          {'\n\n'}• Имэйл хаяг (нэвтрэхэд)
          {'\n'}• Профайлын мэдээлэл (нас, жин, өндөр)
          {'\n'}• Эрүүл мэндийн нөхцөл (та оруулсан тохиолдолд)
          {'\n'}• Жорын дуртай тэмдэглэгээ
          {'\n\n'}Бид таны мэдээллийг гуравдагч этгээдтэй хуваалцахгүй. AI зөвлөгөө өгөхөд л ашиглана.
        </Text>

        <Text
          style={{
            fontSize: Theme.font.lg,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginTop: Theme.space.lg,
            marginBottom: Theme.space.md,
          }}
        >
          Дэлгэрэнгүй
        </Text>

        <Text
          style={{
            fontSize: Theme.font.sm,
            color: Theme.colors.primary,
            textDecorationLine: 'underline',
          }}
          onPress={() => void Linking.openURL('https://food-app-aclb.vercel.app/privacy')}
        >
          food-app-aclb.vercel.app/privacy
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}
