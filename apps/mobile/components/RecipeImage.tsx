import { Image } from 'expo-image'
import { memo, useEffect, useState, type ReactNode } from 'react'
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'

import { getRecipePlaceholder } from '../lib/image-utils'
import { ImageShimmer } from './ImageShimmer'

type RecipeImageProps = {
  imageUrl: string | null
  mealType: string
  height: number
  borderRadius?: number
  topCornersOnly?: boolean
  style?: StyleProp<ViewStyle>
  children?: ReactNode
}

function RecipeImageComponent({
  imageUrl,
  mealType,
  height,
  borderRadius = 12,
  topCornersOnly = true,
  style,
  children,
}: RecipeImageProps) {
  const [isLoading, setIsLoading] = useState(Boolean(imageUrl))
  const [hasError, setHasError] = useState(false)
  const showImage = Boolean(imageUrl) && !hasError
  const radiusStyle = topCornersOnly
    ? {
        borderTopLeftRadius: borderRadius,
        borderTopRightRadius: borderRadius,
      }
    : { borderRadius }

  useEffect(() => {
    setHasError(false)
    setIsLoading(Boolean(imageUrl))
  }, [imageUrl])

  return (
    <View
      style={[
        styles.wrapper,
        radiusStyle,
        { height, backgroundColor: getRecipePlaceholder(mealType) },
        style,
      ]}
    >
      {showImage ? (
        <Image
          cachePolicy="memory-disk"
          contentFit="cover"
          onError={() => {
            setHasError(true)
            setIsLoading(false)
          }}
          onLoadEnd={() => setIsLoading(false)}
          onLoadStart={() => setIsLoading(true)}
          source={{ uri: imageUrl ?? '' }}
          style={styles.image}
          transition={180}
        />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderIcon}>🍽️</Text>
        </View>
      )}
      {showImage && isLoading ? <ImageShimmer /> : null}
      {children}
    </View>
  )
}

export const RecipeImage = memo(RecipeImageComponent)

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    overflow: 'hidden',
  },
  image: {
    height: '100%',
    width: '100%',
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  placeholderIcon: {
    fontSize: 40,
  },
})
