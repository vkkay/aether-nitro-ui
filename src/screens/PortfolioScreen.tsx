import { useMemo, useRef, useState } from 'react'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import {
  createStackNavigator,
  SharedElement,
  useNavigation,
  type StackNavigationProp,
} from 'nitro-ui-navigation'
import {
  GestureRecognizerState,
  Image,
  PanGestureRecognizer,
  ScrollView,
  ScrollViewContent,
  TapGestureRecognizer,
  Text,
  useSafeAreaInsets,
  View,
  type ImageProps,
  type ViewRef,
} from 'nitro-ui-renderer'
import arrowUpRightIcon from '../assets/icons/arrow-up-right.svg'
import chevronLeftIcon from '../assets/icons/chevron-left.svg'
import plusIcon from '../assets/icons/plus.svg'
import sparkIcon from '../assets/icons/spark.svg'
import swapIcon from '../assets/icons/swap.svg'
import { FpsPill } from '../components/FpsMonitor'
import { SpringButton } from '../components/SpringButton'
import { AssetMonogramPalettes, useTheme } from '../theme'

export interface HoldingItem {
  id: string
  symbol: string
  name: string
  category: string
  shares: string
  price: string
  value: string
  changePct: string
  positive: boolean
  paletteIndex: number
  bars: readonly number[]
  marketCap: string
  peRatio: string
}

const HOLDINGS: readonly HoldingItem[] = [
  {
    id: 'hold-aapl',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    category: '纳斯达克 · 消费科技',
    shares: '180 股',
    price: '$248.60',
    value: '¥321,480',
    changePct: '+2.14%',
    positive: true,
    paletteIndex: 0,
    bars: [42, 48, 45, 58, 66, 72, 84, 92],
    marketCap: '$3.78T',
    peRatio: '32.4x',
  },
  {
    id: 'hold-nvda',
    symbol: 'NVDA',
    name: 'NVIDIA Corp.',
    category: '纳斯达克 · AI 算力',
    shares: '310 股',
    price: '$156.40',
    value: '¥348,620',
    changePct: '+4.82%',
    positive: true,
    paletteIndex: 2,
    bars: [36, 44, 52, 60, 74, 68, 86, 98],
    marketCap: '$3.84T',
    peRatio: '46.1x',
  },
  {
    id: 'hold-btc',
    symbol: 'BTC',
    name: 'Bitcoin Spot ETF',
    category: '数字资产 · 现货基金',
    shares: '4.25 份',
    price: '$98,420',
    value: '¥296,150',
    changePct: '+3.26%',
    positive: true,
    paletteIndex: 3,
    bars: [50, 56, 53, 64, 70, 78, 82, 90],
    marketCap: '$1.94T',
    peRatio: '—',
  },
  {
    id: 'hold-msft',
    symbol: 'MSFT',
    name: 'Microsoft Corp.',
    category: '纳斯达克 · 云与智能',
    shares: '64 股',
    price: '$462.10',
    value: '¥212,480',
    changePct: '-0.48%',
    positive: false,
    paletteIndex: 1,
    bars: [80, 78, 74, 76, 70, 72, 68, 66],
    marketCap: '$3.43T',
    peRatio: '34.8x',
  },
  {
    id: 'hold-tsm',
    symbol: 'TSM',
    name: 'TSMC ADR',
    category: '纽交所 · 半导体制造',
    shares: '72 股',
    price: '$206.85',
    value: '¥106,190',
    changePct: '+1.67%',
    positive: true,
    paletteIndex: 4,
    bars: [48, 52, 55, 62, 65, 70, 76, 82],
    marketCap: '$1.07T',
    peRatio: '25.9x',
  },
]

type PortfolioStackParams = {
  PortfolioHome: undefined
  HoldingDetail: { holding: HoldingItem }
}

const PortfolioStack = createStackNavigator<PortfolioStackParams>()

function AssetMonogram({ item, size }: { item: HoldingItem; size: number }) {
  const pair = AssetMonogramPalettes[item.paletteIndex % AssetMonogramPalettes.length] ?? AssetMonogramPalettes[0]
  return (
    <SharedElement id={item.id}>
      <View
        layout={{
          width: size,
          height: size,
          justifyContent: 'center',
          alignItems: 'center',
        }}
        style={{
          background: {
            type: 'linear-gradient',
            colors: [pair[0], pair[1]],
            start: { x: 0, y: 0 },
            end: { x: 1, y: 1 },
          },
          cornerRadius: size > 64 ? 22 : 14,
        }}
      >
        <Text
          fontSize={size > 64 ? 22 : 12}
          fontWeight="bold"
          color={0xffffffff}
          numberOfLines={1}
        >
          {item.symbol.slice(0, 4)}
        </Text>
      </View>
    </SharedElement>
  )
}

function QuickActionTile({
  label,
  icon,
  onPress,
}: {
  label: string
  icon: ImageProps['image']
  onPress: () => void
}) {
  const theme = useTheme()
  const onPressRef = useRef(onPress)
  onPressRef.current = onPress

  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = (_r, view) => {
      view.animateSpring(0.28, 0.65, () => {
        view.setScale(0.92, 0.92, 1)
      }).startAnimation()
      setTimeout(() => {
        view.animateSpring(0.32, 0.65, () => {
          view.setScale(1, 1, 1)
        }).startAnimation()
      }, 90)
      onPressRef.current()
    }
    return [tap]
  }, [])

  return (
    <View layout={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <LiquidGlassView
        interactive
        effect="regular"
        gestureRecognizers={gestures}
        layout={{
          width: 56,
          height: 56,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: isLiquidGlassSupported ? 0 : 1,
        }}
        style={{
          background: isLiquidGlassSupported ? undefined : theme.surface,
          borderColor: theme.hairline,
          cornerRadius: 18,
        }}
      >
        <Image
          image={icon}
          layout={{ width: 22, height: 22 }}
          style={{ tintColor: theme.ink }}
        />
      </LiquidGlassView>
      <Text fontSize={12} fontWeight="medium" color={theme.inkSecondary} numberOfLines={1}>
        {label}
      </Text>
    </View>
  )
}

function HoldingRow({
  item,
  isLast,
  onOpen,
}: {
  item: HoldingItem
  isLast: boolean
  onOpen: (holding: HoldingItem) => void
}) {
  const theme = useTheme()
  const itemRef = useRef(item)
  itemRef.current = item
  const openRef = useRef(onOpen)
  openRef.current = onOpen

  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => openRef.current(itemRef.current)
    return [tap]
  }, [])

  const deltaColor = item.positive ? theme.gain : theme.loss
  const deltaBg = item.positive ? theme.gainSoft : theme.lossSoft

  return (
    <View>
      <View
        gestureRecognizers={gestures}
        layout={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 14,
          gap: 12,
        }}
      >
        <AssetMonogram item={item} size={44} />

        <View layout={{ flex: 1, gap: 3 }}>
          <Text fontSize={15} fontWeight="semibold" color={theme.ink} numberOfLines={1}>
            {item.name}
          </Text>
          <Text fontSize={12} color={theme.inkSecondary} numberOfLines={1}>
            {`${item.shares} · ${item.price}`}
          </Text>
        </View>

        {/* Minimal Sparkline Bars */}
        <View layout={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2.5, height: 26, marginRight: 4 }}>
          {item.bars.map((val, idx) => (
            <View
              key={`b-${idx}`}
              layout={{ width: 3, height: Math.max(5, Math.round((val / 100) * 24)) }}
              style={{
                background: deltaColor,
                cornerRadius: 2,
                opacity: 0.35 + (idx / item.bars.length) * 0.65,
              }}
            />
          ))}
        </View>

        <View layout={{ alignItems: 'flex-end', gap: 4 }}>
          <Text fontSize={15} fontWeight="semibold" color={theme.ink} numberOfLines={1}>
            {item.value}
          </Text>
          <View
            layout={{ paddingHorizontal: 7, paddingVertical: 2 }}
            style={{ background: deltaBg, cornerRadius: 6 }}
          >
            <Text fontSize={11} fontWeight="semibold" color={deltaColor} numberOfLines={1}>
              {item.changePct}
            </Text>
          </View>
        </View>
      </View>

      {!isLast && (
        <View
          layout={{ height: 1, marginLeft: 72, marginRight: 16 }}
          style={{ background: theme.hairline }}
        />
      )}
    </View>
  )
}

function PortfolioHomeScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<PortfolioStackParams, 'PortfolioHome'>>()
  const [actionToast, setActionToast] = useState<string>('长按或拖动黑曜石资产卡体验原生弹簧阻尼')
  const cardStageRef = useRef<ViewRef | null>(null)

  const cardPanGestures = useMemo(() => {
    const pan = new PanGestureRecognizer()
    pan.onPan = (recognizer, view) => {
      const stage = cardStageRef.current ?? view
      const state = recognizer.state
      if (state === GestureRecognizerState.Began) {
        view.animateSpring(0.24, 0.72, () => {
          view.setScale(1.025, 1.025, 1)
        }).startAnimation()
      } else if (state === GestureRecognizerState.Changed) {
        const t = recognizer.translation(stage)
        const dx = Math.max(-72, Math.min(72, t.x * 0.65))
        const dy = Math.max(-36, Math.min(36, t.y * 0.5))
        view.setTranslation(dx, dy, 0)
        view.setRotation(dx * 0.09)
      } else if (
        state === GestureRecognizerState.Ended ||
        state === GestureRecognizerState.Cancelled
      ) {
        view.animateSpring(0.56, 0.58, () => {
          view.setTranslation(0, 0, 0)
          view.setRotation(0)
          view.setScale(1, 1, 1)
        }).startAnimation()
      }
    }
    return [pan]
  }, [])

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: theme.canvas }}>
      <ScrollView layout={{ flex: 1 }}>
        <ScrollViewContent layout={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 22 }}>
          {/* Editorial Top Header */}
          <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View layout={{ gap: 2 }}>
              <Text fontSize={12} fontWeight="semibold" color={theme.inkSecondary}>
                AETHER PRIVATE WEALTH
              </Text>
              <Text fontSize={28} fontWeight="bold" color={theme.ink}>
                资产总览
              </Text>
            </View>
            <FpsPill />
          </View>

          {/* Interactive Obsidian Card — Direct Nitro HybridObject Physics */}
          <View ref={cardStageRef} layout={{ paddingVertical: 2 }}>
            <View
              gestureRecognizers={cardPanGestures}
              layout={{
                padding: 22,
                gap: 20,
                borderWidth: 1,
              }}
              style={{
                background: {
                  type: 'linear-gradient',
                  colors: [theme.obsidianTop, theme.obsidianBottom],
                  start: { x: 0, y: 0 },
                  end: { x: 1, y: 1 },
                },
                borderColor: 0xffffff1a,
                cornerRadius: 26,
                boxShadow: [
                  {
                    offsetX: 0,
                    offsetY: 16,
                    blurRadius: 30,
                    color: theme.isDark ? 0x00000099 : 0x1d1d1f33,
                  },
                ],
              }}
            >
              <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View
                    layout={{ width: 28, height: 20, borderWidth: 1 }}
                    style={{
                      background: {
                        type: 'linear-gradient',
                        colors: [0xd4af37ff, 0x92400eff],
                        start: { x: 0, y: 0 },
                        end: { x: 1, y: 1 },
                      },
                      borderColor: 0xfde68a66,
                      cornerRadius: 5,
                    }}
                  />
                  <Text fontSize={12} fontWeight="semibold" color={0xffffffaa}>
                    OBSIDIAN METAL · 8824
                  </Text>
                </View>
                <View
                  layout={{ paddingHorizontal: 9, paddingVertical: 4 }}
                  style={{ background: 0x30d15826, cornerRadius: 999 }}
                >
                  <Text fontSize={11} fontWeight="semibold" color={0x30d158ff}>
                    +1.45% 今日
                  </Text>
                </View>
              </View>

              <View layout={{ gap: 6 }}>
                <Text fontSize={12} color={0xffffff88}>
                  总净资产估值（CNY）
                </Text>
                <Text fontSize={34} fontWeight="bold" color={0xffffffff}>
                  ¥1,284,920.50
                </Text>
                <Text fontSize={13} fontWeight="medium" color={0x30d158ff}>
                  +¥18,420.00 今日浮盈 · 120Hz 原生渲染
                </Text>
              </View>

              <View
                layout={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingTop: 14,
                  borderWidth: 0,
                }}
              >
                <View layout={{ gap: 2 }}>
                  <Text fontSize={11} color={0xffffff77}>可用现金</Text>
                  <Text fontSize={14} fontWeight="semibold" color={0xffffffff}>¥148,200</Text>
                </View>
                <View layout={{ gap: 2 }}>
                  <Text fontSize={11} color={0xffffff77}>持仓市值</Text>
                  <Text fontSize={14} fontWeight="semibold" color={0xffffffff}>¥1,136,720</Text>
                </View>
                <View layout={{ gap: 2, alignItems: 'flex-end' }}>
                  <Text fontSize={11} color={0xffffff77}>年化收益</Text>
                  <Text fontSize={14} fontWeight="semibold" color={0xfbbf24ff}>+24.8%</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Liquid Glass Quick Actions */}
          <View layout={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <QuickActionTile
              label="存入"
              icon={plusIcon}
              onPress={() => setActionToast('已触发 LiquidGlass 原生存入快捷入口')}
            />
            <QuickActionTile
              label="划转"
              icon={arrowUpRightIcon}
              onPress={() => setActionToast('已触发全球多币种实时划转')}
            />
            <QuickActionTile
              label="兑换"
              icon={swapIcon}
              onPress={() => setActionToast('汇率实时锁定：USD/CNY 7.1842')}
            />
            <QuickActionTile
              label="智投"
              icon={sparkIcon}
              onPress={() => setActionToast('组合夏普比率 2.18 · 风险评级稳健')}
            />
          </View>

          {/* Subtle Status Hint */}
          <View
            layout={{
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderWidth: 1,
            }}
            style={{
              background: theme.surface,
              borderColor: theme.hairline,
              cornerRadius: 14,
            }}
          >
            <Text fontSize={12} color={theme.inkSecondary} numberOfLines={1}>
              {actionToast}
            </Text>
          </View>

          {/* Holdings Card Group */}
          <View layout={{ gap: 10 }}>
            <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 }}>
              <Text fontSize={18} fontWeight="bold" color={theme.ink}>
                核心持仓
              </Text>
              <Text fontSize={12} color={theme.action}>
                点击体验共享元素转场
              </Text>
            </View>

            <View
              layout={{ borderWidth: 1, overflow: 'hidden' }}
              style={{
                background: theme.surface,
                borderColor: theme.hairline,
                cornerRadius: 22,
              }}
            >
              {HOLDINGS.map((item, idx) => (
                <HoldingRow
                  key={item.id}
                  item={item}
                  isLast={idx === HOLDINGS.length - 1}
                  onOpen={(holding) => navigation.push('HoldingDetail', { holding })}
                />
              ))}
            </View>
          </View>
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

function HoldingDetailScreen({
  route,
}: {
  route: { params: PortfolioStackParams['HoldingDetail'] }
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<PortfolioStackParams, 'HoldingDetail'>>()
  const { holding } = route.params
  const [range, setRange] = useState<'1D' | '1W' | '1M' | '1Y'>('1M')
  const [orderNotice, setOrderNotice] = useState<string>('')

  const ranges: readonly ('1D' | '1W' | '1M' | '1Y')[] = ['1D', '1W', '1M', '1Y']
  const rangeFactor = range === '1D' ? 0.85 : range === '1W' ? 0.94 : range === '1M' ? 1 : 1.12
  const deltaColor = holding.positive ? theme.gain : theme.loss

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: theme.canvas }}>
      <ScrollView layout={{ flex: 1 }}>
        <ScrollViewContent layout={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36, gap: 20 }}>
          {/* Nav Bar */}
          <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <SpringButton
              label="返回"
              icon={chevronLeftIcon}
              variant="glass"
              compact
              onPress={() => navigation.goBack()}
            />
            <FpsPill />
          </View>

          {/* Hero Identity with SharedElement */}
          <View layout={{ alignItems: 'center', gap: 12, paddingTop: 4 }}>
            <AssetMonogram item={holding} size={84} />
            <View layout={{ alignItems: 'center', gap: 4 }}>
              <Text fontSize={24} fontWeight="bold" color={theme.ink}>
                {holding.name}
              </Text>
              <Text fontSize={13} color={theme.inkSecondary}>
                {holding.category}
              </Text>
            </View>
            <Text fontSize={36} fontWeight="bold" color={theme.ink}>
              {holding.price}
            </Text>
            <View
              layout={{ paddingHorizontal: 12, paddingVertical: 5 }}
              style={{
                background: holding.positive ? theme.gainSoft : theme.lossSoft,
                cornerRadius: 999,
              }}
            >
              <Text fontSize={13} fontWeight="semibold" color={deltaColor}>
                {`${holding.changePct} · ${range} 区间走势`}
              </Text>
            </View>
          </View>

          {/* Clean Bar Chart Surface */}
          <View
            layout={{ padding: 20, gap: 18, borderWidth: 1 }}
            style={{
              background: theme.surface,
              borderColor: theme.hairline,
              cornerRadius: 24,
            }}
          >
            <View
              layout={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                height: 128,
                gap: 8,
                paddingHorizontal: 4,
              }}
            >
              {holding.bars.map((val, idx) => {
                const h = Math.max(16, Math.min(122, Math.round(val * rangeFactor)))
                return (
                  <View
                    key={`bar-${idx}`}
                    layout={{ flex: 1, height: h }}
                    style={{
                      background: deltaColor,
                      cornerRadius: 8,
                      opacity: 0.25 + (idx / holding.bars.length) * 0.75,
                    }}
                  />
                )
              })}
            </View>

            <View layout={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              {ranges.map((r) => (
                <SpringButton
                  key={r}
                  label={r}
                  active={range === r}
                  compact
                  onPress={() => setRange(r)}
                />
              ))}
            </View>
          </View>

          {/* Metrics Grid */}
          <View layout={{ flexDirection: 'row', gap: 12 }}>
            <View
              layout={{ flex: 1, padding: 16, gap: 4, borderWidth: 1 }}
              style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 18 }}
            >
              <Text fontSize={12} color={theme.inkSecondary}>总市值</Text>
              <Text fontSize={18} fontWeight="bold" color={theme.ink}>{holding.marketCap}</Text>
            </View>
            <View
              layout={{ flex: 1, padding: 16, gap: 4, borderWidth: 1 }}
              style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 18 }}
            >
              <Text fontSize={12} color={theme.inkSecondary}>市盈率 (TTM)</Text>
              <Text fontSize={18} fontWeight="bold" color={theme.ink}>{holding.peRatio}</Text>
            </View>
          </View>

          {/* CTA Bar */}
          <View layout={{ flexDirection: 'row', gap: 12 }}>
            <View layout={{ flex: 1 }}>
              <SpringButton
                label={`加仓 ${holding.symbol}`}
                variant="primary"
                onPress={() => setOrderNotice(`已模拟提交 ${holding.symbol} 市价买入委托`)}
              />
            </View>
            <View layout={{ flex: 1 }}>
              <SpringButton
                label="减持"
                variant="glass"
                onPress={() => setOrderNotice(`已打开 ${holding.symbol} 限价卖出面板`)}
              />
            </View>
          </View>

          {orderNotice.length > 0 && (
            <Text fontSize={13} color={theme.action} textAlign="center">
              {orderNotice}
            </Text>
          )}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

export function PortfolioTabNavigator() {
  return (
    <PortfolioStack.Navigator initialRouteName="PortfolioHome" screenOptions={{ headerShown: false }}>
      <PortfolioStack.Screen name="PortfolioHome" component={PortfolioHomeScreen} />
      <PortfolioStack.Screen
        name="HoldingDetail"
        component={HoldingDetailScreen}
        options={({ route }) => ({
          sharedElementId: route.params.holding.id,
        })}
      />
    </PortfolioStack.Navigator>
  )
}
