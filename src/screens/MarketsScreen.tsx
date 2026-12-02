import { useEffect, useMemo, useRef, useState } from 'react'
import {
  createStackNavigator,
  SharedElement,
  useNavigation,
  type StackNavigationProp,
} from 'nitro-ui-navigation'
import {
  createListDataSource,
  List,
  TapGestureRecognizer,
  Text,
  useSafeAreaInsets,
  View,
  type ListDataSource,
  type ListItem,
  type ListRenderers,
} from 'nitro-ui-renderer'
import chevronLeftIcon from '../assets/icons/chevron-left.svg'
import { FpsPill } from '../components/FpsMonitor'
import { SpringButton } from '../components/SpringButton'
import { AssetMonogramPalettes, useTheme } from '../theme'

export interface TickerData {
  id: string
  symbol: string
  name: string
  sector: '科技' | '加密' | 'ETF'
  price: number
  priceText: string
  changePct: number
  changeText: string
  positive: boolean
  volumeText: string
  paletteIndex: number
}

type MarketRows = {
  header: { title: string; countText: string }
  ticker: TickerData
}

type MarketStackParams = {
  MarketsList: undefined
  TickerDetail: { ticker: TickerData }
}

const MarketStack = createStackNavigator<MarketStackParams>()

const PREFIXES = ['AET', 'NVX', 'QNT', 'SOL', 'ARC', 'VLT', 'NXS', 'LUMEN', 'ORBT', 'STRM'] as const
const NAMES = [
  'Aether Quantum',
  'Novus Silicon',
  'Solstice Cloud',
  'Helios Robotics',
  'Vanguard Index',
  'Meridian Compute',
  'Lumina BioTech',
  'Stratos Energy',
] as const
const SECTORS: readonly ('科技' | '加密' | 'ETF')[] = ['科技', '加密', 'ETF']

const TOTAL_TICKERS = 10000

function formatTicker(
  id: string,
  symbol: string,
  name: string,
  sector: '科技' | '加密' | 'ETF',
  price: number,
  changePct: number,
  volumeText: string,
  paletteIndex: number,
): TickerData {
  const positive = changePct >= 0
  return {
    id,
    symbol,
    name,
    sector,
    price,
    priceText: `$${price.toFixed(2)}`,
    changePct,
    changeText: `${positive ? '+' : ''}${changePct.toFixed(2)}%`,
    positive,
    volumeText,
    paletteIndex,
  }
}

function generateMarketCatalog(count: number): TickerData[] {
  const out: TickerData[] = new Array(count)
  for (let i = 0; i < count; i++) {
    const prefix = PREFIXES[i % PREFIXES.length] ?? 'AET'
    const suffix = i < 10 ? '' : String(i % 1000)
    const symbol = `${prefix.slice(0, 3)}${suffix}`
    const name = `${NAMES[i % NAMES.length]} #${i + 1}`
    const sector = SECTORS[i % SECTORS.length] ?? '科技'
    const price = 18 + ((i * 73.17) % 860)
    const changePct = (((i * 29) % 1600) - 700) / 100
    const vol = (1.2 + ((i * 19) % 880) / 10).toFixed(1)
    out[i] = formatTicker(
      `tk-${i}`,
      symbol,
      name,
      sector,
      price,
      changePct,
      `量 ${vol}M`,
      i % AssetMonogramPalettes.length,
    )
  }
  return out
}

function buildRowsFromCatalog(
  catalog: readonly TickerData[],
  sectorFilter: '全部' | '科技' | '加密' | 'ETF',
): ListItem<MarketRows>[] {
  const rows: ListItem<MarketRows>[] = []
  let group = 0
  let visible = 0
  for (let i = 0; i < catalog.length; i++) {
    const tk = catalog[i]!
    if (sectorFilter !== '全部' && tk.sector !== sectorFilter) continue
    if (visible % 50 === 0) {
      group += 1
      rows.push({
        type: 'header',
        key: `grp-${sectorFilter}-${group}`,
        data: {
          title: sectorFilter === '全部' ? `全球精选市场 · 区块 ${group}` : `${sectorFilter}板块 · 区块 ${group}`,
          countText: `#${visible + 1} – #${visible + 50}`,
        },
      })
    }
    rows.push({
      type: 'ticker',
      key: tk.id,
      data: tk,
    })
    visible += 1
  }
  return rows
}

function TickerBadge({ ticker, size }: { ticker: TickerData; size: number }) {
  const pair = AssetMonogramPalettes[ticker.paletteIndex % AssetMonogramPalettes.length] ?? AssetMonogramPalettes[0]
  return (
    <SharedElement id={ticker.id}>
      <View
        layout={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}
        style={{
          background: {
            type: 'linear-gradient',
            colors: [pair[0], pair[1]],
            start: { x: 0, y: 0 },
            end: { x: 1, y: 1 },
          },
          cornerRadius: size > 64 ? 22 : 12,
        }}
      >
        <Text fontSize={size > 64 ? 20 : 11} fontWeight="bold" color={0xffffffff} numberOfLines={1}>
          {ticker.symbol.slice(0, 4)}
        </Text>
      </View>
    </SharedElement>
  )
}

function TickerRowView({
  ticker,
  onOpen,
}: {
  ticker: TickerData
  onOpen: (t: TickerData) => void
}) {
  const theme = useTheme()
  const tickerRef = useRef(ticker)
  tickerRef.current = ticker
  const openRef = useRef(onOpen)
  openRef.current = onOpen

  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => openRef.current(tickerRef.current)
    return [tap]
  }, [])

  const deltaColor = ticker.positive ? theme.gain : theme.loss
  const deltaBg = ticker.positive ? theme.gainSoft : theme.lossSoft

  return (
    <View layout={{ paddingHorizontal: 16, paddingVertical: 4 }}>
      <View
        gestureRecognizers={gestures}
        layout={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          paddingVertical: 12,
          gap: 12,
          borderWidth: 1,
        }}
        style={{
          background: theme.surface,
          borderColor: theme.hairline,
          cornerRadius: 16,
        }}
      >
        <TickerBadge ticker={ticker} size={40} />
        <View layout={{ flex: 1, gap: 2 }}>
          <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text fontSize={14} fontWeight="bold" color={theme.ink} numberOfLines={1}>
              {ticker.symbol}
            </Text>
            <Text fontSize={11} color={theme.inkTertiary} numberOfLines={1}>
              {ticker.sector}
            </Text>
          </View>
          <Text fontSize={12} color={theme.inkSecondary} numberOfLines={1}>
            {`${ticker.name} · ${ticker.volumeText}`}
          </Text>
        </View>
        <View layout={{ alignItems: 'flex-end', gap: 4 }}>
          <Text fontSize={15} fontWeight="semibold" color={theme.ink} numberOfLines={1}>
            {ticker.priceText}
          </Text>
          <View
            layout={{ paddingHorizontal: 8, paddingVertical: 2.5 }}
            style={{ background: deltaBg, cornerRadius: 7 }}
          >
            <Text fontSize={11} fontWeight="semibold" color={deltaColor} numberOfLines={1}>
              {ticker.changeText}
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}

function MarketsListScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<MarketStackParams, 'MarketsList'>>()
  const [sector, setSector] = useState<'全部' | '科技' | '加密' | 'ETF'>('全部')
  const [liveFeed, setLiveFeed] = useState(false)
  const [telemetry, setTelemetry] = useState('10,000 支标的 · 主线程同步复用池已就绪')

  const catalogRef = useRef<TickerData[] | null>(null)
  if (catalogRef.current === null) {
    catalogRef.current = generateMarketCatalog(TOTAL_TICKERS)
  }

  const [dataSource] = useState<ListDataSource<MarketRows>>(() => {
    const t0 = performance.now()
    const ds = createListDataSource<MarketRows>({
      isContentEqualByType: {
        header: (a, b) => a.data.title === b.data.title && a.data.countText === b.data.countText,
        ticker: (a, b) =>
          a.data.priceText === b.data.priceText && a.data.changeText === b.data.changeText,
      },
    })
    ds.replaceData(buildRowsFromCatalog(catalogRef.current!, '全部'), false)
    const dt = performance.now() - t0
    setTimeout(() => setTelemetry(`首屏装载 10,000 条行情耗时 ${dt.toFixed(1)} ms`), 0)
    return ds
  })

  const renderers = useMemo<ListRenderers<MarketRows>>(
    () => ({
      header: ({ item }) => (
        <View
          layout={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: 6,
          }}
        >
          <Text fontSize={12} fontWeight="semibold" color={theme.inkSecondary}>
            {item.data.title}
          </Text>
          <Text fontSize={11} color={theme.inkTertiary}>
            {item.data.countText}
          </Text>
        </View>
      ),
      ticker: ({ item }) => (
        <TickerRowView
          ticker={item.data}
          onOpen={(tk) => navigation.push('TickerDetail', { ticker: tk })}
        />
      ),
    }),
    [navigation, theme],
  )

  const handleFilter = (nextSector: '全部' | '科技' | '加密' | 'ETF') => {
    setSector(nextSector)
    const t0 = performance.now()
    const rows = buildRowsFromCatalog(catalogRef.current!, nextSector)
    dataSource.replaceData(rows, false)
    const dt = performance.now() - t0
    setTelemetry(`切换「${nextSector}」(${rows.length} 行) Diff 耗时 ${dt.toFixed(1)} ms`)
  }

  const handleSortByGain = () => {
    const t0 = performance.now()
    const sorted = [...catalogRef.current!].sort((a, b) => b.changePct - a.changePct)
    catalogRef.current = sorted
    const rows = buildRowsFromCatalog(sorted, sector)
    dataSource.replaceData(rows, false)
    const dt = performance.now() - t0
    setTelemetry(`10,000 条全量按涨幅排序 + 同步提交耗时 ${dt.toFixed(1)} ms`)
  }

  useEffect(() => {
    if (!liveFeed) return
    const timer = setInterval(() => {
      const t0 = performance.now()
      let touched = 0
      const maxScan = Math.min(28, dataSource.itemCount)
      for (let i = 0; i < maxScan && touched < 6; i++) {
        const idx = 1 + Math.floor(Math.random() * Math.max(1, maxScan - 1))
        const row = dataSource.getItem(idx)
        if (row.type === 'ticker') {
          const drift = (Math.random() - 0.48) * 2.4
          const nextPrice = Math.max(1, row.data.price + drift)
          const nextPct = Math.max(-19.9, Math.min(29.9, row.data.changePct + drift * 0.15))
          dataSource.updateItem(idx, {
            ...row,
            data: formatTicker(
              row.data.id,
              row.data.symbol,
              row.data.name,
              row.data.sector,
              nextPrice,
              nextPct,
              row.data.volumeText,
              row.data.paletteIndex,
            ),
          })
          touched += 1
        }
      }
      const dt = performance.now() - t0
      setTelemetry(`实时撮合推流 · 定点刷新 ${touched} 支耗时 ${dt.toFixed(2)} ms`)
    }, 220)
    return () => clearInterval(timer)
  }, [liveFeed, dataSource])

  const sectors: readonly ('全部' | '科技' | '加密' | 'ETF')[] = ['全部', '科技', '加密', 'ETF']

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: theme.canvas }}>
      <View layout={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, gap: 12 }}>
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View layout={{ gap: 2 }}>
            <Text fontSize={12} fontWeight="semibold" color={theme.inkSecondary}>
              GLOBAL LIVE MARKETS
            </Text>
            <Text fontSize={28} fontWeight="bold" color={theme.ink}>
              全球行情
            </Text>
          </View>
          <FpsPill />
        </View>

        <View layout={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {sectors.map((s) => (
            <SpringButton
              key={s}
              label={s}
              active={sector === s}
              compact
              onPress={() => handleFilter(s)}
            />
          ))}
        </View>

        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <View layout={{ flex: 1 }}>
            <Text fontSize={12} color={theme.inkSecondary} numberOfLines={1}>
              {telemetry}
            </Text>
          </View>
          <SpringButton label="万行排序" variant="glass" compact onPress={handleSortByGain} />
          <SpringButton
            label={liveFeed ? '暂停跳价' : '实时跳价'}
            active={liveFeed}
            compact
            onPress={() => setLiveFeed((v) => !v)}
          />
        </View>
      </View>

      <List
        dataSource={dataSource}
        renderers={renderers}
        estimatedItemSize={76}
        contentPadding={{ bottom: 24 }}
        layout={{ flex: 1 }}
      />
    </View>
  )
}

function TickerDetailScreen({
  route,
}: {
  route: { params: MarketStackParams['TickerDetail'] }
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<MarketStackParams, 'TickerDetail'>>()
  const { ticker } = route.params
  const deltaColor = ticker.positive ? theme.gain : theme.loss

  return (
    <View
      layout={{ flex: 1, paddingTop: insets.top + 12, paddingHorizontal: 20, gap: 20 }}
      style={{ background: theme.canvas }}
    >
      <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <SpringButton
          label="返回行情"
          icon={chevronLeftIcon}
          variant="glass"
          compact
          onPress={() => navigation.goBack()}
        />
        <FpsPill />
      </View>

      <View
        layout={{ padding: 28, alignItems: 'center', gap: 14, borderWidth: 1 }}
        style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 26 }}
      >
        <TickerBadge ticker={ticker} size={88} />
        <Text fontSize={24} fontWeight="bold" color={theme.ink}>{ticker.symbol}</Text>
        <Text fontSize={14} color={theme.inkSecondary}>{`${ticker.name} · ${ticker.sector}`}</Text>
        <Text fontSize={38} fontWeight="bold" color={theme.ink}>{ticker.priceText}</Text>
        <View
          layout={{ paddingHorizontal: 14, paddingVertical: 6 }}
          style={{ background: ticker.positive ? theme.gainSoft : theme.lossSoft, cornerRadius: 999 }}
        >
          <Text fontSize={14} fontWeight="semibold" color={deltaColor}>
            {`${ticker.changeText} · ${ticker.volumeText}`}
          </Text>
        </View>
      </View>

      <View
        layout={{ padding: 18, gap: 8, borderWidth: 1 }}
        style={{ background: theme.surface, borderColor: theme.hairline, cornerRadius: 20 }}
      >
        <Text fontSize={15} fontWeight="semibold" color={theme.ink}>
          原生列表 + 共享元素转场
        </Text>
        <Text fontSize={13} color={theme.inkSecondary}>
          从 10,000 条原生复用行中点击展开，在 iOS 26 真机上自动启用 UIKit 交互式 Zoom 转场，在 Android 17 上驱动原生 Fragment 共享元素动画。
        </Text>
      </View>
    </View>
  )
}

export function MarketsTabNavigator() {
  return (
    <MarketStack.Navigator initialRouteName="MarketsList" screenOptions={{ headerShown: false }}>
      <MarketStack.Screen name="MarketsList" component={MarketsListScreen} />
      <MarketStack.Screen
        name="TickerDetail"
        component={TickerDetailScreen}
        options={({ route }) => ({
          sharedElementId: route.params.ticker.id,
        })}
      />
    </MarketStack.Navigator>
  )
}
