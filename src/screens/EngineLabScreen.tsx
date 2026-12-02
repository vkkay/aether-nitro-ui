import { useEffect, useMemo, useRef, useState } from 'react'
import {
  GestureRecognizerState,
  PanGestureRecognizer,
  ScrollView,
  ScrollViewContent,
  Text,
  useSafeAreaInsets,
  View,
  type ViewRef,
} from 'nitro-ui-renderer'
import {
  clearPerfRecords,
  recordPerfEvent,
  useLivePerf,
  usePerfRecords,
} from '../components/FpsMonitor'
import { SpringButton } from '../components/SpringButton'
import { AssetMonogramPalettes, useTheme } from '../theme'

const NODE_PRESETS = [256, 512, 1024, 1536] as const
const PARTICLE_COUNT = 18
const DAMPING_PRESETS = [
  { label: '高弹 0.35', value: 0.35 },
  { label: '丝滑 0.60', value: 0.6 },
  { label: '稳重 0.90', value: 0.9 },
] as const

type LabTab = 'physics' | 'starlight' | 'records'

/**
 * Isolated non-scrolling physics stage so PanGestureRecognizer never fights a parent ScrollView.
 * Demonstrates direct Nitro HybridObject calls with 0 React re-renders during drag & spring bursts.
 */
function PhysicsStage() {
  const theme = useTheme()
  const [damping, setDamping] = useState<number>(0.55)
  const [waveMode, setWaveMode] = useState<'rest' | 'tide' | 'orbit'>('rest')
  const renderCountRef = useRef(0)
  renderCountRef.current += 1

  const dampingRef = useRef(damping)
  dampingRef.current = damping
  const stageRef = useRef<ViewRef | null>(null)
  const particleRefs = useRef<(ViewRef | null)[]>([])

  const panGestures = useMemo(() => {
    const pan = new PanGestureRecognizer()
    pan.onPan = (recognizer, view) => {
      const parent = stageRef.current ?? view
      const state = recognizer.state
      if (state === GestureRecognizerState.Began) {
        view.animateSpring(0.22, 0.72, () => {
          view.setScale(1.05, 1.05, 1)
        }).startAnimation()
      } else if (state === GestureRecognizerState.Changed) {
        const t = recognizer.translation(parent)
        const dx = Math.max(-130, Math.min(130, t.x))
        const dy = Math.max(-78, Math.min(78, t.y))
        view.setTranslation(dx, dy, 0)
        view.setRotation(dx * 0.085)
      } else if (
        state === GestureRecognizerState.Ended ||
        state === GestureRecognizerState.Cancelled
      ) {
        view.animateSpring(0.56, dampingRef.current, () => {
          view.setTranslation(0, 0, 0)
          view.setRotation(0)
          view.setScale(1, 1, 1)
        }).startAnimation()
      }
    }
    return [pan]
  }, [])

  const triggerSpringMatrix = (mode: 'rest' | 'tide' | 'orbit') => {
    const t0 = performance.now()
    setWaveMode(mode)
    const d = dampingRef.current
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const node = particleRefs.current[i]
      if (!node) continue
      const col = i % 6
      const row = Math.floor(i / 6)
      if (mode === 'rest') {
        node.animateSpring(0.52, d, () => {
          node.setTranslation(0, 0, 0)
          node.setRotation(0)
          node.setScale(1, 1, 1)
        }).startAnimation()
      } else if (mode === 'tide') {
        const dx = (col - 2.5) * 11
        const dy = Math.sin(col * 0.9 + row) * 18
        node.animateSpring(0.6, d, () => {
          node.setTranslation(dx, dy, 0)
          node.setRotation((col - 2.5) * 15)
          node.setScale(1.14, 1.14, 1)
        }).startAnimation()
      } else {
        const angle = (i / PARTICLE_COUNT) * Math.PI * 2
        node.animateSpring(0.66, d, () => {
          node.setTranslation(Math.cos(angle) * 30, Math.sin(angle) * 20, 0)
          node.setRotation(180 + i * 12)
          node.setScale(0.84, 0.84, 1)
        }).startAnimation()
      }
    }
    const dt = performance.now() - t0
    recordPerfEvent('原生弹簧', `18 节点并发动画 (${mode})`, dt)
  }

  return (
    <View layout={{ flex: 1, paddingHorizontal: 20, paddingBottom: 16, gap: 12 }}>
      {/* Zero Re-render Proof Banner */}
      <View
        layout={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderWidth: 1,
        }}
        style={{ background: theme.gainSoft, borderColor: theme.gain, cornerRadius: 14 }}
      >
        <Text fontSize={12} fontWeight="semibold" color={theme.ink}>
          当前舞台 React 重渲染次数（拖卡不增加）：
        </Text>
        <Text fontSize={15} fontWeight="bold" color={theme.gain}>
          {`${renderCountRef.current} 次`}
        </Text>
      </View>

      {/* Damping Controls */}
      <View layout={{ flexDirection: 'row', gap: 8 }}>
        {DAMPING_PRESETS.map((preset) => (
          <SpringButton
            key={preset.label}
            label={preset.label}
            active={Math.abs(damping - preset.value) < 0.01}
            compact
            onPress={() => setDamping(preset.value)}
          />
        ))}
      </View>

      {/* Dedicated Non-Scrolling 360-Degree Drag Stage */}
      <View
        ref={stageRef}
        layout={{
          height: 196,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 1,
          overflow: 'hidden',
        }}
        style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 24 }}
      >
        <View
          gestureRecognizers={panGestures}
          layout={{
            width: 248,
            height: 124,
            padding: 18,
            justifyContent: 'space-between',
            borderWidth: 1,
          }}
          style={{
            background: {
              type: 'linear-gradient',
              colors: [theme.obsidianTop, theme.obsidianBottom],
              start: { x: 0, y: 0 },
              end: { x: 1, y: 1 },
            },
            borderColor: 0xffffff22,
            cornerRadius: 20,
            boxShadow: [
              {
                offsetX: 0,
                offsetY: 14,
                blurRadius: 26,
                color: theme.isDark ? 0x00000099 : 0x1d1d1f40,
              },
            ],
          }}
        >
          <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text fontSize={11} fontWeight="bold" color={0xfbbf24ff}>
              OBSIDIAN HYBRID CARD
            </Text>
            <Text fontSize={11} color={0xffffff99}>
              0ms Bridge
            </Text>
          </View>
          <View layout={{ gap: 3 }}>
            <Text fontSize={17} fontWeight="bold" color={0xffffffff}>
              按住我 360° 任意猛甩
            </Text>
            <Text fontSize={12} color={0xffffffbb}>
              无滚动冲突 · 松手后按所选阻尼弹簧回弹
            </Text>
          </View>
        </View>
      </View>

      {/* 18-Node Concurrent Native Spring Matrix */}
      <View
        layout={{ flex: 1, padding: 16, gap: 12, borderWidth: 1 }}
        style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 22 }}
      >
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text fontSize={14} fontWeight="bold" color={theme.ink}>
            18 节点并发原生弹簧矩阵
          </Text>
          <Text fontSize={11} color={theme.action}>animateSpring()</Text>
        </View>

        <View layout={{ flexDirection: 'row', gap: 8 }}>
          <SpringButton label="正弦潮汐" active={waveMode === 'tide'} compact onPress={() => triggerSpringMatrix('tide')} />
          <SpringButton label="星云聚散" active={waveMode === 'orbit'} compact onPress={() => triggerSpringMatrix('orbit')} />
          <SpringButton label="归零复位" active={waveMode === 'rest'} compact onPress={() => triggerSpringMatrix('rest')} />
        </View>

        <View
          layout={{
            flex: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {Array.from({ length: PARTICLE_COUNT }, (_, idx) => {
            const pair = AssetMonogramPalettes[idx % AssetMonogramPalettes.length] ?? AssetMonogramPalettes[0]
            return (
              <View
                key={`sp-${idx}`}
                ref={(el) => {
                  particleRefs.current[idx] = el
                }}
                layout={{ width: 44, height: 30, justifyContent: 'center', alignItems: 'center' }}
                style={{
                  background: {
                    type: 'linear-gradient',
                    colors: [pair[0], pair[1]],
                    start: { x: 0, y: 0 },
                    end: { x: 1, y: 1 },
                  },
                  cornerRadius: 10,
                }}
              >
                <Text fontSize={11} fontWeight="semibold" color={0xffffffff}>
                  {`${idx + 1}`}
                </Text>
              </View>
            )
          })}
        </View>
      </View>
    </View>
  )
}

function StarlightStage() {
  const theme = useTheme()
  const [nodeCount, setNodeCount] = useState<number>(512)
  const [leafWidth, setLeafWidth] = useState<number>(28)
  const [pulsing, setPulsing] = useState<boolean>(false)
  const [treeGen, setTreeGen] = useState<number>(1)
  const [lastLeafMs, setLastLeafMs] = useState<number>(0)
  const [avgLeafMs, setAvgLeafMs] = useState<number>(0)
  const [mountMs, setMountMs] = useState<number>(0)

  const startRef = useRef<number | null>(null)
  const kindRef = useRef<'leaf' | 'mount' | null>(null)
  const samplesRef = useRef<number[]>([])

  useEffect(() => {
    if (startRef.current === null) return
    const dt = performance.now() - startRef.current
    const kind = kindRef.current
    startRef.current = null
    kindRef.current = null
    if (kind === 'mount') {
      setMountMs(dt)
      recordPerfEvent('Starlight', `整树挂载 ${nodeCount} 节点`, dt)
    } else if (kind === 'leaf') {
      setLastLeafMs(dt)
      const list = samplesRef.current
      list.push(dt)
      if (list.length > 30) list.shift()
      setAvgLeafMs(list.reduce((a, b) => a + b, 0) / list.length)
      if (!pulsing) {
        recordPerfEvent('Starlight', `${nodeCount} 节点单叶改宽`, dt)
      }
    }
  }, [leafWidth, treeGen, nodeCount, pulsing])

  useEffect(() => {
    if (!pulsing) return
    let rafId = 0
    let phase = 0
    const step = () => {
      phase += 0.14
      const nextW = Math.round(22 + ((Math.sin(phase) + 1) / 2) * 118)
      startRef.current = performance.now()
      kindRef.current = 'leaf'
      setLeafWidth(nextW)
      rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [pulsing])

  const gridRows = useMemo(() => {
    const cols = 16
    const rows = Math.ceil(nodeCount / cols)
    const result: number[][] = []
    for (let r = 0; r < rows; r++) {
      const row: number[] = []
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c
        if (idx < nodeCount) row.push(idx)
      }
      result.push(row)
    }
    return result
  }, [nodeCount])

  return (
    <ScrollView layout={{ flex: 1 }}>
      <ScrollViewContent layout={{ paddingHorizontal: 20, paddingBottom: 32, gap: 12 }}>
        {/* Starlight Timing Row */}
        <View layout={{ flexDirection: 'row', gap: 10 }}>
          <View
            layout={{ flex: 1, padding: 12, gap: 3, borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 16 }}
          >
            <Text fontSize={11} color={theme.inkSecondary}>单叶重排</Text>
            <Text fontSize={18} fontWeight="bold" color={theme.gain}>{`${lastLeafMs.toFixed(1)}ms`}</Text>
            <Text fontSize={10} color={theme.inkTertiary}>{`均值 ${avgLeafMs.toFixed(1)}ms`}</Text>
          </View>
          <View
            layout={{ flex: 1, padding: 12, gap: 3, borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 16 }}
          >
            <Text fontSize={11} color={theme.inkSecondary}>整树挂载</Text>
            <Text fontSize={18} fontWeight="bold" color={theme.action}>{`${mountMs.toFixed(1)}ms`}</Text>
            <Text fontSize={10} color={theme.inkTertiary}>{`${nodeCount} 个原生View`}</Text>
          </View>
        </View>

        <View layout={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {NODE_PRESETS.map((n) => (
            <SpringButton
              key={n}
              label={`${n} 节点`}
              active={nodeCount === n}
              compact
              onPress={() => {
                setPulsing(false)
                samplesRef.current = []
                startRef.current = performance.now()
                kindRef.current = 'mount'
                setNodeCount(n)
              }}
            />
          ))}
        </View>

        <View layout={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <SpringButton
            label={pulsing ? '停止单叶脉动' : '开启单叶脉动'}
            active={pulsing}
            compact
            onPress={() => setPulsing((p) => !p)}
          />
          <SpringButton
            label={`单步改叶宽 (${leafWidth}pt)`}
            variant="glass"
            compact
            onPress={() => {
              startRef.current = performance.now()
              kindRef.current = 'leaf'
              setLeafWidth((w) => (w > 110 ? 22 : w + 28))
            }}
          />
          <SpringButton
            label="重建整树测速"
            variant="glass"
            compact
            onPress={() => {
              setPulsing(false)
              startRef.current = performance.now()
              kindRef.current = 'mount'
              setTreeGen((g) => g + 1)
            }}
          />
        </View>

        {/* Active Leaf Banner */}
        <View
          layout={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 8,
            gap: 8,
            borderWidth: 1,
          }}
          style={{ background: theme.surface, borderColor: theme.gain, cornerRadius: 12 }}
        >
          <View
            layout={{ width: leafWidth, height: 22, justifyContent: 'center', alignItems: 'center' }}
            style={{ background: theme.gain, cornerRadius: 6 }}
          >
            <Text fontSize={10} fontWeight="bold" color={0xffffffff} numberOfLines={1}>
              {`${leafWidth}`}
            </Text>
          </View>
          <Text fontSize={11} color={theme.inkSecondary} numberOfLines={1}>
            绿色块为动态叶子，触发 Starlight 脏追踪局部重排
          </Text>
        </View>

        {/* Native View Matrix */}
        <View
          key={`grid-${treeGen}-${nodeCount}`}
          layout={{ padding: 12, gap: 3, borderWidth: 1 }}
          style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 18 }}
        >
          {gridRows.map((row, rIdx) => (
            <View key={`row-${rIdx}`} layout={{ flexDirection: 'row', gap: 3 }}>
              {row.map((cellIdx) => {
                const isLeaf = cellIdx === 0
                const shade = isLeaf
                  ? theme.gain
                  : cellIdx % 5 === 0
                    ? theme.action
                    : theme.surfaceMuted
                return (
                  <View
                    key={`cell-${cellIdx}`}
                    layout={{
                      flex: isLeaf ? undefined : 1,
                      width: isLeaf ? leafWidth : undefined,
                      height: 9,
                    }}
                    style={{
                      background: shade,
                      cornerRadius: 3,
                      opacity: isLeaf ? 1 : 0.78,
                    }}
                  />
                )
              })}
            </View>
          ))}
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}

function PerfRecordsStage() {
  const theme = useTheme()
  const records = usePerfRecords()

  return (
    <ScrollView layout={{ flex: 1 }}>
      <ScrollViewContent layout={{ paddingHorizontal: 20, paddingBottom: 32, gap: 12 }}>
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text fontSize={14} fontWeight="bold" color={theme.ink}>
            {`真机实测流水（共 ${records.length} 条）`}
          </Text>
          <SpringButton label="清空记录" variant="glass" compact onPress={clearPerfRecords} />
        </View>

        {records.length === 0 ? (
          <View
            layout={{ padding: 28, alignItems: 'center', borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 20 }}
          >
            <Text fontSize={13} color={theme.inkSecondary}>
              去「行情」或「Starlight」点几个测试按钮，这里会自动记录精确毫秒耗时！
            </Text>
          </View>
        ) : (
          <View
            layout={{ borderWidth: 1, overflow: 'hidden' }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 20 }}
          >
            {records.map((rec, idx) => (
              <View key={rec.id}>
                <View
                  layout={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    gap: 10,
                  }}
                >
                  <View layout={{ flex: 1, gap: 2 }}>
                    <Text fontSize={13} fontWeight="semibold" color={theme.ink} numberOfLines={1}>
                      {rec.summary}
                    </Text>
                    <Text fontSize={11} color={theme.inkTertiary}>
                      {`${rec.time} · ${rec.category}`}
                    </Text>
                  </View>
                  <View
                    layout={{ paddingHorizontal: 9, paddingVertical: 4 }}
                    style={{ background: theme.gainSoft, cornerRadius: 8 }}
                  >
                    <Text fontSize={12} fontWeight="bold" color={theme.gain}>
                      {`${rec.durationMs.toFixed(2)} ms`}
                    </Text>
                  </View>
                </View>
                {idx < records.length - 1 && (
                  <View layout={{ height: 1, marginHorizontal: 14 }} style={{ background: theme.hairline }} />
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollViewContent>
    </ScrollView>
  )
}

export function EngineLabScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const [activeTab, setActiveTab] = useState<LabTab>('physics')
  const perf = useLivePerf(true, `engine:${activeTab}`)

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: theme.canvas }}>
      {/* Fixed Header + Live Real-Device Telemetry Recorder */}
      <View layout={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 12 }}>
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View layout={{ gap: 2 }}>
            <Text fontSize={12} fontWeight="semibold" color={theme.inkSecondary}>
              REAL-DEVICE TELEMETRY & LAB
            </Text>
            <Text fontSize={28} fontWeight="bold" color={theme.ink}>
              引擎实验室
            </Text>
          </View>
          <SpringButton label="重置计数" variant="glass" compact onPress={perf.reset} />
        </View>

        {/* Real-Time Hardware Recorder Strip */}
        <View layout={{ flexDirection: 'row', gap: 8 }}>
          <View
            layout={{ flex: 1, padding: 11, gap: 2, borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 16 }}
          >
            <Text fontSize={10} color={theme.inkSecondary}>实时帧率</Text>
            <Text fontSize={18} fontWeight="bold" color={theme.gain}>{`${perf.fps} FPS`}</Text>
          </View>
          <View
            layout={{ flex: 1, padding: 11, gap: 2, borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 16 }}
          >
            <Text fontSize={10} color={theme.inkSecondary}>P95 帧耗时</Text>
            <Text fontSize={18} fontWeight="bold" color={theme.action}>{`${perf.p95Ms.toFixed(1)}ms`}</Text>
          </View>
          <View
            layout={{ flex: 1, padding: 11, gap: 2, borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 16 }}
          >
            <Text fontSize={10} color={theme.inkSecondary}>累计掉帧</Text>
            <Text
              fontSize={18}
              fontWeight="bold"
              color={perf.droppedFrames === 0 ? theme.gain : theme.loss}
            >
              {`${perf.droppedFrames} 帧`}
            </Text>
          </View>
        </View>

        {/* Clean Mode Switcher */}
        <View layout={{ flexDirection: 'row', gap: 8 }}>
          <SpringButton
            label="手势弹簧"
            active={activeTab === 'physics'}
            compact
            onPress={() => setActiveTab('physics')}
          />
          <SpringButton
            label="Starlight压测"
            active={activeTab === 'starlight'}
            compact
            onPress={() => setActiveTab('starlight')}
          />
          <SpringButton
            label="实测记录"
            active={activeTab === 'records'}
            compact
            onPress={() => setActiveTab('records')}
          />
        </View>
      </View>

      {/* Active Stage */}
      {activeTab === 'physics' && <PhysicsStage />}
      {activeTab === 'starlight' && <StarlightStage />}
      {activeTab === 'records' && <PerfRecordsStage />}
    </View>
  )
}
