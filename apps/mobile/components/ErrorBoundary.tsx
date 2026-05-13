import React from 'react'
import { Pressable, SafeAreaView, Text, View } from 'react-native'

import { Theme } from '@/lib/theme'

type Props = {
  children: React.ReactNode
  fallback?: React.ReactNode
}

type State = {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (__DEV__) {
      console.error('[ErrorBoundary] Caught error:', error)
      console.error('[ErrorBoundary] Component stack:', info.componentStack)
    }

    // TODO: send to remote crash reporting (e.g. Sentry)
    // import * as Sentry from '@sentry/react-native'
    // Sentry.captureException(error, { extra: { componentStack: info.componentStack } })
  }

  reset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return <>{this.props.fallback}</>
      }

      return (
        <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }}>
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: Theme.space.xl,
            }}
          >
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                backgroundColor: '#FEE2E2',
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: Theme.space.xl,
              }}
            >
              <Text style={{ fontSize: 32 }}>⚠️</Text>
            </View>

            <Text
              style={{
                fontSize: Theme.font.xl,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
                textAlign: 'center',
                marginBottom: Theme.space.md,
              }}
            >
              Алдаа гарлаа
            </Text>

            <Text
              style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.textSecondary,
                textAlign: 'center',
                lineHeight: 20,
                marginBottom: Theme.space.xxxl,
              }}
            >
              Аппликейшнд гэнэтийн алдаа гарлаа.{'\n'}
              Дахин оролдох эсвэл аппыг дахин эхлүүлнэ үү.
            </Text>

            {__DEV__ && this.state.error ? (
              <View
                style={{
                  backgroundColor: '#FEF2F2',
                  borderRadius: Theme.radius.md,
                  padding: Theme.space.md,
                  marginBottom: Theme.space.xl,
                  width: '100%',
                  borderWidth: 1,
                  borderColor: '#FECACA',
                }}
              >
                <Text
                  style={{
                    fontSize: Theme.font.xs,
                    color: '#991B1B',
                    fontFamily: Theme.font.family,
                  }}
                >
                  {this.state.error.message}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={this.reset}
              style={({ pressed }) => ({
                backgroundColor: pressed ? Theme.colors.primaryDark : Theme.colors.primary,
                borderRadius: Theme.radius.md,
                paddingVertical: Theme.space.md,
                paddingHorizontal: Theme.space.xxxl,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Text
                style={{
                  fontSize: Theme.font.base,
                  fontFamily: Theme.font.familyMedium,
                  color: '#fff',
                }}
              >
                Дахин оролдох
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      )
    }

    return <>{this.props.children}</>
  }
}
