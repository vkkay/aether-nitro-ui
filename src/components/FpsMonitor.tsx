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

export interface PerfSnapshot {
  fps: number
  frameMs: number
  p95Ms: number
  maxFrameMs: number
  droppedFrames: number
  totalFrames: number
}

export interface LivePerfStats extends PerfSnapshot {
  reset: () => void
}

// Global singleton rAF loop so multiple mounted tabs never spin redundant rAF timers
let currentSnapshot: PerfSnapshot = {
  fps: 120,
  frameMs: 8.3,
  p95Ms: 8.3,
  maxFrameMs: 8.3,
  droppedFrames: 0,
  totalFrames: 0,
}

const perfSubscribers = new Set<(snap: PerfSnapshot) => void>()
let rafHandle = 0
let prevNow = 0
let windowStart = 0
let windowFrames = 0
let windowMaxMs = 0
let totalFrames = 0
let droppedFrames = 0
let recentDeltas: number[] = []
let estimatedRefreshMs = 16.67

function resetSingletonPerf() {
  prevNow = performance.now()
  windowStart = prevNow
  windowFrames = 0
  windowMaxMs = 0
  totalFrames = 0
  droppedFrames = 0
  recentDeltas = []
  currentSnapshot = {
    fps: Math.round(1000 / estimatedRefreshMs),
    frameMs: estimatedRefreshMs,
    p95Ms: estimatedRefreshMs,
    maxFrameMs: estimatedRefreshMs,
    droppedFrames: 0,
    totalFrames: 0,
  }
  for (const fn of perfSubscribers) fn(currentSnapshot)
}

function tickSingleton(now: number) {
  if (perfSubscribers.size === 0) {
    rafHandle = 0
    return
  }

  const dt = now - prevNow
  prevNow = now

  if (dt > 2 && dt < 500) {
    totalFrames += 1
    windowFrames += 1
    if (dt > windowMaxMs) windowMaxMs = dt
    recentDeltas.push(dt)
    if (recentDeltas.length > 120) recentDeltas.shift()

    if (dt < 10.5) estimatedRefreshMs = 8.33
    const dropThreshold = estimatedRefreshMs * 1.45
    if (totalFrames > 15 && dt > dropThreshold) {
      droppedFrames += 1
    }
  }

  const elapsed = now - windowStart
  if (elapsed >= 450) {
    const fps = windowFrames > 0 ? Math.min(165, Math.round((windowFrames * 1000) / elapsed)) : 0
    const frameMs = windowFrames > 0 ? elapsed / windowFrames : estimatedRefreshMs
    const sorted = [...recentDeltas].sort((a, b) => a - b)
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
    const p95Ms = sorted[p95Idx] ?? frameMs
    currentSnapshot = {
      fps,
      frameMs,
      p95Ms,
      maxFrameMs: windowMaxMs,
      droppedFrames,
      totalFrames,
    }
    for (const fn of perfSubscribers) fn(currentSnapshot)
    windowFrames = 0
    windowMaxMs = 0
    windowStart = now
  }

  rafHandle = requestAnimationFrame(tickSingleton)
}

function ensureSingletonLoop() {
  if (rafHandle === 0 && perfSubscribers.size > 0) {
    prevNow = performance.now()
    windowStart = prevNow
    rafHandle = requestAnimationFrame(tickSingleton)
  }
}

export function useLivePerf(active = true, _sourceTag = 'screen'): LivePerfStats {
  const [stats, setStats] = useState<PerfSnapshot>(currentSnapshot)

  useEffect(() => {
    if (!active) return
    const listener = (snap: PerfSnapshot) => setStats(snap)
    perfSubscribers.add(listener)
    ensureSingletonLoop()
    return () => {
      perfSubscribers.delete(listener)
      if (perfSubscribers.size === 0 && rafHandle !== 0) {
        cancelAnimationFrame(rafHandle)
        rafHandle = 0
      }
    }
  }, [active])

  return {
    ...stats,
    reset: resetSingletonPerf,
  }
}

export function FpsPill({ active = true, tag = 'pill' }: { active?: boolean; tag?: string }) {
  const theme = useTheme()
  const { fps, frameMs } = useLivePerf(active, tag)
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
