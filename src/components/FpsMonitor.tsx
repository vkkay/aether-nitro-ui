import { useEffect, useState } from 'react'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import { Text, View } from 'nitro-ui-renderer'
import { useTheme } from '../theme'

export interface PerfRecord {
  id: number
  time: string
  category: string
  summary: string
  durationMs: number
}

const perfRecords: PerfRecord[] = []
const recordListeners = new Set<() => void>()
let recordSeq = 0

export function recordPerfEvent(category: string, summary: string, durationMs: number): void {
  recordSeq += 1
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  const entry: PerfRecord = {
    id: recordSeq,
    time: `${hh}:${mm}:${ss}`,
    category,
    summary,
    durationMs,
  }
  perfRecords.unshift(entry)
  if (perfRecords.length > 20) perfRecords.pop()
  console.info(`[PERF] ${entry.time} [${category}] ${summary} (${durationMs.toFixed(2)}ms)`)
  for (const fn of recordListeners) fn()
}

export function clearPerfRecords(): void {
  perfRecords.length = 0
  for (const fn of recordListeners) fn()
}

export function usePerfRecords(): readonly PerfRecord[] {
  const [, setTick] = useState(0)
  useEffect(() => {
    const listener = () => setTick((t) => t + 1)
    recordListeners.add(listener)
    return () => {
      recordListeners.delete(listener)
    }
  }, [])
  return perfRecords
}

export interface LivePerfStats {
  fps: number
  frameMs: number
  p95Ms: number
  droppedFrames: number
  totalFrames: number
  reset: () => void
}

export function useLivePerf(active = true): LivePerfStats {
  const [stats, setStats] = useState({
    fps: 60,
    frameMs: 16.6,
    p95Ms: 16.7,
    droppedFrames: 0,
    totalFrames: 0,
  })
  const [resetEpoch, setResetEpoch] = useState(0)

  useEffect(() => {
    if (!active) return
    let rafId = 0
    let prevNow = performance.now()
    let windowStart = prevNow
    let windowFrames = 0
    let totalFrames = 0
    let droppedFrames = 0
    const recentDeltas: number[] = []
    let estimatedRefreshMs = 16.67

    const tick = (now: number) => {
      const dt = now - prevNow
      prevNow = now

      if (dt > 2 && dt < 200) {
        totalFrames += 1
        windowFrames += 1
        recentDeltas.push(dt)
        if (recentDeltas.length > 90) recentDeltas.shift()

        // Dynamically detect 60Hz (~16.7ms) vs 120Hz (~8.3ms) display
        if (dt < 10.5) estimatedRefreshMs = 8.33
        const dropThreshold = estimatedRefreshMs * 1.45
        if (totalFrames > 10 && dt > dropThreshold) {
          droppedFrames += 1
        }
      }

      const elapsed = now - windowStart
      if (elapsed >= 400) {
        const fps = windowFrames > 0 ? Math.min(165, Math.round((windowFrames * 1000) / elapsed)) : 0
        const frameMs = windowFrames > 0 ? elapsed / windowFrames : estimatedRefreshMs
        const sorted = [...recentDeltas].sort((a, b) => a - b)
        const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
        const p95Ms = sorted[p95Idx] ?? frameMs
        setStats({ fps, frameMs, p95Ms, droppedFrames, totalFrames })
        windowFrames = 0
        windowStart = now
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [active, resetEpoch])

  return {
    ...stats,
    reset: () => setResetEpoch((e) => e + 1),
  }
}

export function FpsPill({ active = true }: { active?: boolean }) {
  const theme = useTheme()
  const { fps, frameMs } = useLivePerf(active)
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
