import { useMemo, useRef } from 'react'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import {
  AnimationCurve,
  GestureRecognizerState,
  Image,
  LongPressGestureRecognizer,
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

  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = (_recognizer, view) => {
      view.animate(0.08, AnimationCurve.EaseOut, () => {
        view.setScale(0.95, 0.95, 1)
      }).startAnimation()
      setTimeout(() => {
        view.animateSpring(0.34, 0.7, () => {
          view.setScale(1, 1, 1)
        }).startAnimation()
      }, 75)
      onPressRef.current()
    }

    const press = new LongPressGestureRecognizer()
    press.minimumPressDuration = 0.08
    press.onLongPress = ({ state }, view) => {
      if (state === GestureRecognizerState.Began) {
        view.animate(0.1, AnimationCurve.EaseOut, () => {
          view.setScale(0.94, 0.94, 1)
        }).startAnimation()
      } else if (
        state === GestureRecognizerState.Ended ||
        state === GestureRecognizerState.Cancelled
      ) {
        view.animateSpring(0.36, 0.7, () => {
          view.setScale(1, 1, 1)
        }).startAnimation()
      }
    }

    return [tap, press]
  }, [])

  const isPrimary = variant === 'primary' || active
  const useGlass = variant === 'glass' && isLiquidGlassSupported && !isPrimary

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
