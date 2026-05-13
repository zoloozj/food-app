import { Ionicons } from '@expo/vector-icons'
import { useGoBack } from '@/hooks/useGoBack'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { ChatBubble } from '@/components/ChatBubble'
import { LoginGate } from '@/components/LoginGate'
import UpgradeModal from '@/components/UpgradeModal'
import { Button } from '@/components/ui/Button'
import { useAIChat } from '@/hooks/useAIChat'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'

const SUGGESTED_QUESTIONS = [
  '🍳 Өнөөдөр юу хийж идэх вэ?',
  '💪 Уураг ихтэй хоол санал болго',
  '🥗 Илчлэг бага оройн хоол',
  '🌿 Чихрийн шижинд тохирох хоол',
  '👶 Хүүхдэд амттай хоол',
  '⏱ 30 минутад хийх хоол',
  '🔄 Үхрийн махыг юугаар орлуулж болох вэ?',
  '📋 7 хоногийн дэглэм гаргаж өг',
]

function cleanSuggestion(text: string): string {
  return text.replace(/^[^\s]+\s/, '')
}

export default function ChatScreen() {
  const goBack = useGoBack()
  const insets = useSafeAreaInsets()
  const scrollRef = useRef<ScrollView>(null)
  const [input, setInput] = useState('')
  const [showUpgrade, setShowUpgrade] = useState(false)

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ['session'],
    queryFn: () => supabase.auth.getSession().then((r) => r.data.session),
    staleTime: Infinity,
  })

  const {
    messages,
    sendMessage,
    isStreaming,
    clear,
    errorMessage,
    clearError,
    upgradeRequired,
  } = useAIChat()

  useEffect(() => {
    if (messages.length === 0) return

    const timeout = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true })
    }, 100)

    return () => clearTimeout(timeout)
  }, [messages])

  function handleSend() {
    const text = input.trim()
    if (!text || isStreaming) return
    void sendMessage(text)
    setInput('')
  }

  function handleSuggestionTap(text: string) {
    if (isStreaming) return
    void sendMessage(cleanSuggestion(text))
  }

  function handleClear() {
    if (messages.length === 0) return

    if (Platform.OS === 'web') {
      const confirm = (globalThis as unknown as { confirm?: (message: string) => boolean }).confirm
      if (!confirm || confirm('Бүх мессежийг устгах уу?')) clear()
      return
    }

    Alert.alert('Цэвэрлэх', 'Бүх мессежийг устгах уу?', [
      { text: 'Цуцлах', style: 'cancel' },
      { text: 'Устгах', style: 'destructive', onPress: clear },
    ])
  }

  if (sessionLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg, justifyContent: 'center', alignItems: 'center' }} edges={['top']}>
        <ActivityIndicator color={Theme.colors.primary} />
      </SafeAreaView>
    )
  }
  if (!session) return <LoginGate subtitle="AI зөвлөгчтэй ярихын тулд нэвтэрнэ үү" />

  const isEmpty = messages.length === 0
  const canSend = Boolean(input.trim()) && !isStreaming

  // iOS modal-д header өндрийг тооцоход KeyboardAvoidingView-д offset хэрэгтэй
  const keyboardOffset = Platform.OS === 'ios' ? 56 + insets.top : 0

  return (
    <>
      <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: Theme.space.lg,
          paddingVertical: Theme.space.md,
          borderBottomWidth: 0.5,
          borderBottomColor: Theme.colors.borderLight,
        }}
      >
        <Pressable
          onPress={() => goBack()}
          accessibilityLabel="Буцах"
          accessibilityRole="button"
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            justifyContent: 'center',
            alignItems: 'flex-start',
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Ionicons name="chevron-back" size={24} color={Theme.colors.text} />
        </Pressable>

        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: Theme.colors.primaryLight,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Ionicons name="sparkles" size={16} color={Theme.colors.primary} />
            </View>
            <View>
              <Text
                style={{
                  fontSize: Theme.font.base,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.text,
                }}
              >
                AI Зөвлөгч
              </Text>
              <Text
                style={{
                  fontSize: 10,
                  color: isStreaming ? Theme.colors.primary : Theme.colors.textMuted,
                }}
              >
                {isStreaming ? 'Бичиж байна...' : 'Онлайн'}
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={handleClear}
          disabled={isEmpty}
          accessibilityLabel="Чат цэвэрлэх"
          accessibilityRole="button"
          accessibilityHint="Бүх мессежийг устгана"
          accessibilityState={{ disabled: isEmpty }}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            justifyContent: 'center',
            alignItems: 'flex-end',
            opacity: isEmpty ? 0.3 : pressed ? 0.75 : 1,
          })}
        >
          <Ionicons name="trash-outline" size={20} color={Theme.colors.textSecondary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={keyboardOffset}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: Theme.space.lg,
            paddingVertical: Theme.space.md,
            gap: Theme.space.md,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {isEmpty ? (
            <EmptyState onSuggestionTap={handleSuggestionTap} disabled={isStreaming} />
          ) : (
            <>
              {messages.map((message, index) => (
                <ChatBubble
                  key={message.id}
                  message={message}
                  isStreaming={
                    isStreaming &&
                    index === messages.length - 1 &&
                    message.role === 'assistant' &&
                    message.content.length > 0
                  }
                />
              ))}

              {isStreaming && messages[messages.length - 1]?.content === '' ? (
                <View
                  style={{
                    alignSelf: 'flex-start',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    padding: Theme.space.md,
                    backgroundColor: Theme.colors.surface,
                    borderRadius: Theme.radius.lg,
                    borderWidth: 0.5,
                    borderColor: Theme.colors.borderLight,
                  }}
                >
                  <ActivityIndicator size="small" color={Theme.colors.primary} />
                  <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textSecondary }}>
                    Бодож байна...
                  </Text>
                </View>
              ) : null}
            </>
          )}
        </ScrollView>

        <View
          style={{
            borderTopWidth: 0.5,
            borderTopColor: Theme.colors.borderLight,
            backgroundColor: Theme.colors.surface,
            paddingHorizontal: Theme.space.md,
            paddingVertical: Theme.space.sm,
            paddingBottom: Math.max(insets.bottom, Theme.space.sm),
          }}
        >
          {errorMessage ? (
            <View
              style={{
                backgroundColor: upgradeRequired ? '#FFF7ED' : '#FEF2F2',
                borderColor: upgradeRequired ? '#FED7AA' : '#FECACA',
                borderWidth: 0.5,
                borderRadius: Theme.radius.md,
                paddingHorizontal: Theme.space.md,
                paddingVertical: Theme.space.sm,
                marginBottom: Theme.space.sm,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.space.sm }}>
                <Ionicons
                  name={upgradeRequired ? 'sparkles' : 'alert-circle-outline'}
                  size={16}
                  color={upgradeRequired ? Theme.colors.primary : Theme.colors.danger}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: Theme.font.sm,
                    color: upgradeRequired ? Theme.colors.primaryText : '#991B1B',
                  }}
                >
                  {errorMessage}
                </Text>
                <Pressable
                  onPress={clearError}
                  hitSlop={8}
                  accessibilityLabel="Алдааны мэдэгдэл хаах"
                  accessibilityRole="button"
                >
                  <Ionicons
                    name="close"
                    size={16}
                    color={upgradeRequired ? Theme.colors.primaryText : '#991B1B'}
                  />
                </Pressable>
              </View>

              {upgradeRequired ? (
                <View style={{ marginTop: Theme.space.sm }}>
                  <Button
                    title="Pro болох"
                    onPress={() => setShowUpgrade(true)}
                    variant="primary"
                    size="sm"
                    fullWidth
                  />
                </View>
              ) : null}
            </View>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              backgroundColor: Theme.colors.surfaceMuted,
              borderRadius: Theme.radius.xl,
              paddingHorizontal: Theme.space.md,
              paddingVertical: 8,
              minHeight: 44,
              maxHeight: 120,
            }}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Хоолны асуултаа бичнэ үү..."
              placeholderTextColor={Theme.colors.textMuted}
              multiline
              editable={!isStreaming}
              accessibilityLabel="Мессеж бичих"
              accessibilityHint="AI зөвлөгчид хоолтой холбоотой асуулт бичнэ үү"
              style={{
                flex: 1,
                fontSize: Theme.font.base,
                color: Theme.colors.text,
                fontFamily: Theme.font.family,
                maxHeight: 100,
                paddingTop: 6,
                paddingBottom: 6,
              }}
            />
            <Pressable
              onPress={handleSend}
              disabled={!canSend}
              accessibilityLabel="Илгээх"
              accessibilityRole="button"
              accessibilityHint="Мессежийг AI зөвлөгчид илгээнэ"
              accessibilityState={{ disabled: !canSend, busy: isStreaming }}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: canSend ? Theme.colors.primary : Theme.colors.border,
                justifyContent: 'center',
                alignItems: 'center',
                marginLeft: 6,
              }}
            >
              {isStreaming ? (
                <ActivityIndicator size="small" color={Theme.colors.textInverse} />
              ) : (
                <Ionicons name="arrow-up" size={18} color={Theme.colors.textInverse} />
              )}
            </Pressable>
          </View>
          <Text
            style={{
              fontSize: 10,
              color: Theme.colors.textMuted,
              textAlign: 'center',
              marginTop: 4,
            }}
          >
            AI хариулт нь зөвлөгөө шинж чанартай
          </Text>
        </View>
      </KeyboardAvoidingView>
      </SafeAreaView>
      <UpgradeModal visible={showUpgrade} onClose={() => setShowUpgrade(false)} />
    </>
  )
}

function EmptyState({
  onSuggestionTap,
  disabled,
}: {
  onSuggestionTap: (text: string) => void
  disabled?: boolean
}) {
  return (
    <View style={{ flex: 1, paddingTop: 40, paddingBottom: 20 }}>
      <View style={{ alignItems: 'center', marginBottom: Theme.space.xxl }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: Theme.colors.primaryLight,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: Theme.space.md,
          }}
        >
          <Ionicons name="sparkles" size={32} color={Theme.colors.primary} />
        </View>
        <Text
          style={{
            fontSize: Theme.font.xl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginBottom: 6,
          }}
        >
          Сайн уу! 👋
        </Text>
        <Text
          style={{
            fontSize: Theme.font.sm,
            color: Theme.colors.textSecondary,
            textAlign: 'center',
            lineHeight: 20,
            paddingHorizontal: 20,
            marginBottom: Theme.space.lg,
          }}
        >
          Хоолтой холбоотой дурын асуултаа{'\n'}асууж AI-аас зөвлөгөө аваарай
        </Text>
        <Button
          title="Өнөөдрийн хоол асуух"
          onPress={() => onSuggestionTap(SUGGESTED_QUESTIONS[0])}
          variant="primary"
          size="md"
          disabled={disabled}
        />
      </View>

      <View>
        <Text
          style={{
            fontSize: Theme.font.xs,
            color: Theme.colors.textMuted,
            textTransform: 'uppercase',
            letterSpacing: 0,
            marginBottom: Theme.space.sm,
            paddingHorizontal: 4,
          }}
        >
          Жишээ асуулт
        </Text>
        {SUGGESTED_QUESTIONS.map((question) => (
          <Pressable
            key={question}
            onPress={() => onSuggestionTap(question)}
            disabled={disabled}
            accessibilityLabel={cleanSuggestion(question)}
            accessibilityRole="button"
            accessibilityHint="Энэ асуултыг AI-д илгээнэ"
            accessibilityState={{ disabled }}
            style={({ pressed }) => ({
              backgroundColor: pressed ? Theme.colors.primaryLight : Theme.colors.surface,
              borderRadius: Theme.radius.md,
              borderWidth: 0.5,
              borderColor: Theme.colors.borderLight,
              padding: Theme.space.md,
              marginBottom: 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: disabled ? 0.6 : 1,
            })}
          >
            <Text style={{ flex: 1, fontSize: Theme.font.sm, color: Theme.colors.text }}>
              {question}
            </Text>
            <Ionicons name="arrow-up-circle" size={20} color={Theme.colors.textMuted} />
          </Pressable>
        ))}
      </View>
    </View>
  )
}
