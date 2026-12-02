import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ScrollView,
  ScrollViewContent,
  Text,
  useSafeAreaInsets,
  View,
  type ViewRef,
} from 'nitro-ui-renderer'
import { FpsPill } from '../components/FpsMonitor'
import { SpringButton } from '../components/SpringButton'
import { AssetMonogramPalettes, useTheme } from '../theme'

const NODE_PRESETS = [256, 512, 1024, 1536] as const
const PARTICLE_COUNT = 18

export function EngineLabScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()

  const [nodeCount, setNodeCount] = useState<number>(512)
  const [leafWidth, setLeafWidth] = useState<number>(28)
  const [pulsing, setPulsing] = useState<boolean>(false)
  const [treeGen, setTreeGen] = useState<number>(1)
  const [lastLeafMs, setLastLeafMs] = useState<number>(0)
  const [avgLeafMs, setAvgLeafMs] = useState<number>(0)
  const [mountMs, setMountMs] = useState<number>(0)
  const [waveMode, setWaveMode] = useState<'rest' | 'tide' | 'orbit'>('rest')

  const startRef = useRef<number | null>(null)
  const kindRef = useRef<'leaf' | 'mount' | null>(null)
  const samplesRef = useRef<number[]>([])
  const particleRefs = useRef<(ViewRef | null)[]>([])

  useEffect(() => {
    if (startRef.current === null) return
    const dt = performance.now() - startRef.current
    const kind = kindRef.current
    startRef.current = null
    kindRef.current = null
    if (kind === 'mount') {
      setMountMs(dt)
    } else if (kind === 'leaf') {
      setLastLeafMs(dt)
      const list = samplesRef.current
      list.push(dt)
      if (list.length > 30) list.shift()
      setAvgLeafMs(list.reduce((a, b) => a + b, 0) / list.length)
    }
  }, [leafWidth, treeGen, nodeCount])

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

  const triggerSpringMatrix = (mode: 'rest' | 'tide' | 'orbit') => {
    setWaveMode(mode)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const node = particleRefs.current[i]
      if (!node) continue
      const col = i % 6
      const row = Math.floor(i / 6)
      if (mode === 'rest') {
        node.animateSpring(0.54, 0.65, () => {
          node.setTranslation(0, 0, 0)
          node.setRotation(0)
          node.setScale(1, 1, 1)
        }).startAnimation()
      } else if (mode === 'tide') {
        const dx = (col - 2.5) * 10
        const dy = Math.sin(col * 0.9 + row) * 18
        node.animateSpring(0.62, 0.52, () => {
          node.setTranslation(dx, dy, 0)
          node.setRotation((col - 2.5) * 14)
          node.setScale(1.14, 1.14, 1)
        }).startAnimation()
      } else {
        const angle = (i / PARTICLE_COUNT) * Math.PI * 2
        node.animateSpring(0.66, 0.5, () => {
          node.setTranslation(Math.cos(angle) * 28, Math.sin(angle) * 18, 0)
          node.setRotation(180 + i * 12)
          node.setScale(0.84, 0.84, 1)
        }).startAnimation()
      }
    }
  }

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: theme.canvas }}>
      <ScrollView layout={{ flex: 1 }}>
        <ScrollViewContent layout={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 18 }}>
          {/* Header */}
          <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View layout={{ gap: 2 }}>
              <Text fontSize={12} fontWeight="semibold" color={theme.inkSecondary}>
                STARLIGHT & HYBRID BENCHMARK
              </Text>
              <Text fontSize={28} fontWeight="bold" color={theme.ink}>
                引擎实验室
              </Text>
            </View>
            <FpsPill />
          </View>

          {/* Metrics Row */}
          <View layout={{ flexDirection: 'row', gap: 10 }}>
            <View
              layout={{ flex: 1, padding: 14, gap: 4, borderWidth: 1 }}
              style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 18 }}
            >
              <Text fontSize={11} color={theme.inkSecondary}>活跃原生节点</Text>
              <Text fontSize={20} fontWeight="bold" color={theme.ink}>{`${nodeCount}`}</Text>
            </View>
            <View
              layout={{ flex: 1, padding: 14, gap: 4, borderWidth: 1 }}
              style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 18 }}
            >
              <Text fontSize={11} color={theme.inkSecondary}>单叶局部重排</Text>
              <Text fontSize={20} fontWeight="bold" color={theme.gain}>{`${lastLeafMs.toFixed(1)}ms`}</Text>
              <Text fontSize={10} color={theme.inkTertiary}>{`均值 ${avgLeafMs.toFixed(1)}ms`}</Text>
            </View>
            <View
              layout={{ flex: 1, padding: 14, gap: 4, borderWidth: 1 }}
              style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 18 }}
            >
              <Text fontSize={11} color={theme.inkSecondary}>整树重建</Text>
              <Text fontSize={20} fontWeight="bold" color={theme.action}>{`${mountMs.toFixed(1)}ms`}</Text>
            </View>
          </View>

          {/* Concurrent Native Spring Card */}
          <View
            layout={{ padding: 18, gap: 14, borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 22 }}
          >
            <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View layout={{ gap: 2 }}>
                <Text fontSize={16} fontWeight="bold" color={theme.ink}>
                  18 节点并发原生弹簧
                </Text>
                <Text fontSize={12} color={theme.inkSecondary}>
                  通过 Nitro HybridObject 直驱原生层 · 0 次 React 重渲染
                </Text>
              </View>
            </View>

            <View layout={{ flexDirection: 'row', gap: 8 }}>
              <SpringButton label="正弦潮汐" active={waveMode === 'tide'} compact onPress={() => triggerSpringMatrix('tide')} />
              <SpringButton label="星云聚散" active={waveMode === 'orbit'} compact onPress={() => triggerSpringMatrix('orbit')} />
              <SpringButton label="归零复位" active={waveMode === 'rest'} compact onPress={() => triggerSpringMatrix('rest')} />
            </View>

            <View
              layout={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 10,
                paddingVertical: 14,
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

          {/* Starlight Layout Stress Card */}
          <View
            layout={{ padding: 18, gap: 14, borderWidth: 1 }}
            style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 22 }}
          >
            <View layout={{ gap: 2 }}>
              <Text fontSize={16} fontWeight="bold" color={theme.ink}>
                Starlight 局部布局引擎压测
              </Text>
              <Text fontSize={12} color={theme.inkSecondary}>
                高频动态修改深层树单个叶子宽度，验证脏追踪重排速度
              </Text>
            </View>

            <View layout={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {NODE_PRESETS.map((n) => (
                <SpringButton
                  key={n}
                  label={`${n}`}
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
                label={pulsing ? '停止 120Hz 脉动' : '开启 120Hz 脉动'}
                active={pulsing}
                compact
                onPress={() => setPulsing((p) => !p)}
              />
              <SpringButton
                label={`单步 (${leafWidth}pt)`}
                compact
                onPress={() => {
                  startRef.current = performance.now()
                  kindRef.current = 'leaf'
                  setLeafWidth((w) => (w > 110 ? 22 : w + 28))
                }}
              />
              <SpringButton
                label="重建整树"
                compact
                onPress={() => {
                  setPulsing(false)
                  startRef.current = performance.now()
                  kindRef.current = 'mount'
                  setTreeGen((g) => g + 1)
                }}
              />
            </View>

            {/* Refined Heatmap Matrix */}
            <View key={`grid-${treeGen}-${nodeCount}`} layout={{ gap: 3, paddingTop: 4 }}>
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
          </View>
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}
