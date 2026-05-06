import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'

export function ImageShimmer() {
  const progress = useRef(new Animated.Value(0)).current

  useEffect(() => {
    progress.setValue(0)
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 950,
        useNativeDriver: true,
      }),
    )
    loop.start()

    return () => loop.stop()
  }, [progress])

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-120, 360],
  })

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.band, { transform: [{ translateX }, { skewX: '-16deg' }] }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  band: {
    height: '100%',
    width: 90,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
})
