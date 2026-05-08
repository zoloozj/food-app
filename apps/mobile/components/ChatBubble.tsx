import { Ionicons } from '@expo/vector-icons'
import { useEffect, useRef } from 'react'
import { Animated, Text, View } from 'react-native'

import { Theme } from '@/lib/theme'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface Props {
  message: ChatMessage
  isStreaming?: boolean
}

export function ChatBubble({ message, isStreaming = false }: Props) {
  const isUser = message.role === 'user'
  const cursorOpacity = useRef(new Animated.Value(1)).current

  useEffect(() => {
    if (!isStreaming) {
      cursorOpacity.setValue(1)
      return undefined
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, {
          toValue: 0.15,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.timing(cursorOpacity, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    )

    animation.start()
    return () => animation.stop()
  }, [cursorOpacity, isStreaming])

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        marginBottom: 4,
        justifyContent: isUser ? 'flex-end' : 'flex-start',
      }}
    >
      {!isUser ? (
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: Theme.colors.primaryLight,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 2,
          }}
        >
          <Ionicons name="sparkles" size={14} color={Theme.colors.primary} />
        </View>
      ) : null}

      <View
        style={{
          maxWidth: '80%',
          backgroundColor: isUser ? Theme.colors.primary : Theme.colors.surface,
          borderRadius: Theme.radius.lg,
          borderWidth: isUser ? 0 : 0.5,
          borderColor: Theme.colors.borderLight,
          paddingHorizontal: 14,
          paddingVertical: 10,
          ...(isUser ? { borderBottomRightRadius: 4 } : { borderBottomLeftRadius: 4 }),
        }}
      >
        <Text
          style={{
            fontSize: Theme.font.base,
            color: isUser ? Theme.colors.textInverse : Theme.colors.text,
            lineHeight: 22,
            fontFamily: Theme.font.family,
          }}
        >
          {message.content}
          {isStreaming ? (
            <Animated.Text style={{ color: Theme.colors.primary, opacity: cursorOpacity }}>
              ▋
            </Animated.Text>
          ) : null}
        </Text>
      </View>
    </View>
  )
}
