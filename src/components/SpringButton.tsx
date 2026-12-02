import { useMemo, useRef } from 'react'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import {
  Image,
  TapGestureRecognizer,
  Text,
  type ImageProps,
} from 'nitro-ui-renderer'
import { useTheme } from '../theme'

interface SpringButtonProps {
  label: string
  onPress: () => void
  icon?: ImageProps['image']
  variant?: 'primary' | 'glass' | 'subtle'
  active?: boolean
  compact?: boolean
}

/**
 * Clean, single-recognizer button with zero gesture conflict:
 * - On iOS 26+ LiquidGlass buttons, relies purely on Apple's native interactive glass shimmer.
 * - On solid/Android buttons, applies an instant spring rebound without competing LongPress or setTimeout timers.
 */
export function SpringButton({
  label,
  onPress,
  icon,
  variant = 'subtle',
  active = false,
  compact = false,
}: SpringButtonProps) {
  const theme = useTheme()
  const onPressRef = useRef(onPress)
  onPressRef.current = onPress

  const isPrimary = variant === 'primary' || active
  const useGlass = variant === 'glass' && isLiquidGlassSupported && !isPrimary
  const useGlassRef = useRef(useGlass)
  useGlassRef.current = useGlass

  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = (_recognizer, view) => {
      if (!useGlassRef.current) {
        view.setScale(0.95, 0.95, 1)
        view.animateSpring(0.28, 0.68, () => {
          view.setScale(1, 1, 1)
        }).startAnimation()
      }
      onPressRef.current()
    }
    return [tap]
  }, [])

  const bg = useGlass
    ? undefined
    : isPrimary
      ? theme.ink
      : variant === 'glass'
        ? theme.glassFallback
        : theme.surface

  const textColor = isPrimary ? (theme.isDark ? 0x000000ff : theme.white) : theme.ink
  const borderColor = isPrimary ? theme.ink : theme.hairline

  return (
    <LiquidGlassView
      interactive={useGlass}
      effect={useGlass ? 'regular' : 'none'}
      gestureRecognizers={gestures}
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: compact ? 13 : 18,
        paddingVertical: compact ? 8 : 12,
        borderWidth: useGlass ? 0 : 1,
      }}
      style={{
        background: bg,
        borderColor,
        cornerRadius: 999,
      }}
    >
      {icon !== undefined && (
        <Image
          image={icon}
          layout={{ width: compact ? 14 : 16, height: compact ? 14 : 16 }}
          style={{ tintColor: textColor }}
        />
      )}
      <Text
        fontSize={compact ? 12 : 14}
        fontWeight="semibold"
        color={textColor}
        numberOfLines={1}
      >
        {label}
      </Text>
    </LiquidGlassView>
  )
}
