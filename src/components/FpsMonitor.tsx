import { useEffect, useState } from 'react'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import { Text, View } from 'nitro-ui-renderer'
import { useTheme } from '../theme'

export function useLiveFps(active = true): { fps: number; frameMs: number } {
  const [stats, setStats] = useState({ fps: 120, frameMs: 8.3 })

  useEffect(() => {
    if (!active) return
    let rafId = 0
    let frames = 0
    let lastWindow = performance.now()

    const tick = (now: number) => {
      frames += 1
      const elapsed = now - lastWindow
      if (elapsed >= 400) {
        const fps = Math.min(165, Math.round((frames * 1000) / elapsed))
        const frameMs = frames > 0 ? elapsed / frames : 8.3
        setStats({ fps, frameMs })
        frames = 0
        lastWindow = now
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [active])

  return stats
}

export function FpsPill({ active = true }: { active?: boolean }) {
  const theme = useTheme()
  const { fps, frameMs } = useLiveFps(active)
  const dotColor = fps >= 55 ? theme.gain : fps >= 40 ? theme.gold : theme.loss

  return (
    <LiquidGlassView
      effect="regular"
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 11,
        paddingVertical: 6,
        gap: 6,
        borderWidth: isLiquidGlassSupported ? 0 : 1,
      }}
      style={{
        background: isLiquidGlassSupported ? undefined : theme.surface,
        borderColor: theme.hairline,
        cornerRadius: 999,
      }}
    >
      <View
        layout={{ width: 6, height: 6 }}
        style={{ background: dotColor, cornerRadius: 999 }}
      />
      <Text fontSize={12} fontWeight="semibold" color={theme.ink}>
        {`${fps} FPS`}
      </Text>
      <Text fontSize={11} color={theme.inkSecondary}>
        {`${frameMs.toFixed(1)}ms`}
      </Text>
    </LiquidGlassView>
  )
}
