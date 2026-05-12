import { useCallback, useRef, useState } from 'react'
import { Platform } from 'react-native'

import type { ChatMessage } from '@/components/ChatBubble'
import api from '@/lib/api'
import { supabase } from '@/lib/supabase'
import type { UserProfile } from '@/lib/types'

type ChatHistoryMessage = {
  role: 'user' | 'assistant'
  content: string
}

type ChatApiErrorCode = 'daily_limit_reached' | 'topic_not_allowed'

type ChatApiErrorBody = {
  error?: string
  code?: ChatApiErrorCode
  upgrade_required?: boolean
  remaining?: number
}

type ChatUserContext = {
  age: number
  weightKg: number
  heightCm: number
  goal: 'lose_weight' | 'gain_weight' | 'maintain' | 'fitness'
  conditions: string[]
  allergies: string[]
  activityLevel: string
}

type ProfileContext = Pick<
  UserProfile,
  'age' | 'weight_kg' | 'height_cm' | 'goal' | 'conditions' | 'allergies' | 'activity_level'
>

type ProfileFetchResult = {
  data: ProfileContext | null
  error: { message: string } | null
}

function getChatEndpoint(): string {
  const baseURL =
    typeof api.defaults.baseURL === 'string' ? api.defaults.baseURL.replace(/\/$/, '') : ''

  if (baseURL) return `${baseURL}/api/ai/chat`
  if (Platform.OS === 'web') return '/api/ai/chat'
  return '/api/ai/chat'
}

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function normalizeGoal(goal: string | null | undefined): ChatUserContext['goal'] {
  if (goal === 'lose_weight' || goal === 'gain_weight' || goal === 'fitness') return goal
  return 'maintain'
}

function buildUserContext(profile: ProfileContext | null): ChatUserContext {
  return {
    age: profile?.age ?? 0,
    weightKg: profile?.weight_kg ?? 0,
    heightCm: profile?.height_cm ?? 0,
    goal: normalizeGoal(profile?.goal),
    conditions: profile?.conditions ?? [],
    allergies: profile?.allergies ?? [],
    activityLevel: profile?.activity_level ?? 'medium',
  }
}

function timeout<T>(promise: PromiseLike<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms)

    Promise.resolve(promise)
      .then((value) => {
        clearTimeout(timer)
        resolve(value)
      })
      .catch(() => {
        clearTimeout(timer)
        resolve(fallback)
      })
  })
}

async function readChatError(response: Response): Promise<ChatApiErrorBody | null> {
  try {
    const data = (await response.json()) as unknown
    if (!data || typeof data !== 'object') return null
    return data as ChatApiErrorBody
  } catch {
    return null
  }
}

export function useAIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [upgradeRequired, setUpgradeRequired] = useState(false)
  const isStreamingRef = useRef(false)
  const messagesRef = useRef<ChatMessage[]>([])

  const updateMessages = useCallback((updater: (prev: ChatMessage[]) => ChatMessage[]) => {
    setMessages((prev) => {
      const next = updater(prev)
      messagesRef.current = next
      return next
    })
  }, [])

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim()
      if (!trimmed || isStreamingRef.current) return
      setErrorMessage(null)
      setUpgradeRequired(false)

      const history = messagesRef.current
      const userMessage: ChatMessage = {
        id: createId(),
        role: 'user',
        content: trimmed,
      }
      const assistantMessage: ChatMessage = {
        id: createId(),
        role: 'assistant',
        content: '',
      }

      updateMessages((prev) => [...prev, userMessage, assistantMessage])
      isStreamingRef.current = true
      setIsStreaming(true)
      console.log('[AI Chat] sendMessage')

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        let profile: ProfileContext | null = null

        if (session) {
          try {
            const profileResult = await timeout<ProfileFetchResult>(
              supabase
                .from('user_profiles')
                .select('age, weight_kg, height_cm, goal, conditions, allergies, activity_level')
                .eq('id', session.user.id)
                .maybeSingle()
                .then(({ data, error }) => ({
                  data: data as ProfileContext | null,
                  error: error ? { message: error.message } : null,
                })),
              1200,
              { data: null, error: null },
            )

            if (profileResult.error) {
              console.warn(
                '[AI Chat] Profile fetch failed, using default context:',
                profileResult.error.message,
              )
            }

            profile = profileResult.data as ProfileContext | null
          } catch (profileError) {
            console.warn('[AI Chat] Profile fetch crashed, using default context:', profileError)
          }
        } else {
          console.warn('[AI Chat] No Supabase session, sending request without auth token')
        }

        const endpoint = getChatEndpoint()
        console.log('[AI Chat] POST', endpoint)

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        }

        if (session?.access_token) {
          headers.Authorization = `Bearer ${session.access_token}`
        }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message: trimmed,
            user: buildUserContext(profile as ProfileContext | null),
            history: history.map(
              (message): ChatHistoryMessage => ({
                role: message.role,
                content: message.content,
              }),
            ),
          }),
        })
        console.log('[AI Chat] Response', response.status)

        if (!response.ok) {
          const errorBody = await readChatError(response)

          if (response.status === 429 || errorBody?.code === 'daily_limit_reached') {
            const message =
              errorBody?.error ?? 'Өдрийн AI лимит дууслаа. Pro эрхээр үргэлжлүүлээрэй.'

            setUpgradeRequired(errorBody?.upgrade_required ?? true)
            setErrorMessage(message)
            updateMessages((prev) =>
              prev.map((item) =>
                item.id === assistantMessage.id ? { ...item, content: message } : item,
              ),
            )
            return
          }

          if (errorBody?.code === 'topic_not_allowed') {
            const message =
              errorBody.error ??
              'AI зөвлөгч зөвхөн хоол, жор, хооллолт болон шим тэжээлийн асуултад хариулна.'

            setErrorMessage(message)
            updateMessages((prev) =>
              prev.map((item) =>
                item.id === assistantMessage.id ? { ...item, content: message } : item,
              ),
            )
            return
          }

          const message = errorBody?.error ?? `Chat API error: ${response.status}`
          setErrorMessage(message)
          updateMessages((prev) =>
            prev.map((item) =>
              item.id === assistantMessage.id ? { ...item, content: message } : item,
            ),
          )
          return
        }
        if (response.body) {
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let accumulated = ''

          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            accumulated += decoder.decode(value, { stream: true })

            updateMessages((prev) =>
              prev.map((message) =>
                message.id === assistantMessage.id ? { ...message, content: accumulated } : message,
              ),
            )
          }

          const tail = decoder.decode()
          if (tail) {
            accumulated += tail
            updateMessages((prev) =>
              prev.map((message) =>
                message.id === assistantMessage.id ? { ...message, content: accumulated } : message,
              ),
            )
          }
        } else {
          // React Native does not support ReadableStream — read full response as text
          const text = await response.text()
          updateMessages((prev) =>
            prev.map((message) =>
              message.id === assistantMessage.id ? { ...message, content: text } : message,
            ),
          )
        }
      } catch (error) {
        console.error('Chat error:', error)
        setUpgradeRequired(false)
        setErrorMessage('AI зөвлөгчтэй холбогдоход алдаа гарлаа')
        updateMessages((prev) =>
          prev.map((message) =>
            message.id === assistantMessage.id
              ? { ...message, content: 'Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.' }
              : message,
          ),
        )
      } finally {
        isStreamingRef.current = false
        setIsStreaming(false)
      }
    },
    [updateMessages],
  )

  const clear = useCallback(() => {
    messagesRef.current = []
    setMessages([])
    setErrorMessage(null)
    setUpgradeRequired(false)
  }, [])

  const clearError = useCallback(() => {
    setErrorMessage(null)
    setUpgradeRequired(false)
  }, [])

  return { messages, sendMessage, isStreaming, clear, errorMessage, clearError, upgradeRequired }
}
