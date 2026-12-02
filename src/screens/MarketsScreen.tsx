import { useEffect, useMemo, useRef, useState } from 'react'
import {
  createStackNavigator,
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
import { FpsPill, recordPerfEvent } from '../components/FpsMonitor'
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
  badgeColor: number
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

const PREFIXES = ['AET', 'NVX', 'QNT', 'SOL', 'ARC', 'VLT', 'NXS', 'LUM', 'ORB', 'STR'] as const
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
const HEADER_HEIGHT = 36
const ROW_HEIGHT = 68

// Isolated telemetry pub-sub so status text updates never re-render the parent List
let latestMarketBanner = '已装载 10,000 条固定行高原生行情 · 狂滑零白屏'
const bannerListeners = new Set<(msg: string) => void>()
function setMarketBanner(msg: string) {
  latestMarketBanner = msg
  for (const fn of bannerListeners) fn(msg)
}

function MarketTelemetryBanner() {
  const theme = useTheme()
  const [msg, setMsg] = useState(latestMarketBanner)
  useEffect(() => {
    const fn = (next: string) => setMsg(next)
    bannerListeners.add(fn)
    return () => {
      bannerListeners.delete(fn)
    }
  }, [])
  return (
    <View
      layout={{ paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1 }}
      style={{ background: theme.actionSoft, borderColor: theme.action, cornerRadius: 12 }}
    >
      <Text fontSize={12} fontWeight="semibold" color={theme.action} numberOfLines={1}>
        {msg}
      </Text>
    </View>
  )
}

function formatTicker(
  id: string,
  symbol: string,
  name: string,
  sector: '科技' | '加密' | 'ETF',
  price: number,
  changePct: number,
  volumeText: string,
  badgeColor: number,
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
    badgeColor,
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
    const badgeColor = (AssetMonogramPalettes[i % AssetMonogramPalettes.length] ?? AssetMonogramPalettes[0])[0]
    out[i] = formatTicker(`tk-${i}`, symbol, name, sector, price, changePct, `量 ${vol}M`, badgeColor)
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
        height: HEADER_HEIGHT,
        data: {
          title: sectorFilter === '全部' ? `全球精选市场 · 区块 ${group}` : `${sectorFilter}板块 · 区块 ${group}`,
          countText: `#${visible + 1} – #${visible + 50}`,
        },
      })
    }
    rows.push({
      type: 'ticker',
      key: tk.id,
      height: ROW_HEIGHT,
      data: tk,
    })
    visible += 1
  }
  return rows
}

/**
 * Ultra-lean Apple Stocks-style row:
 * - Fixed height (68pt) avoids dynamic self-sizing measurement during fast flings
 * - Solid monogram badge (no per-row linear-gradient or offscreen shadow pass)
 * - Minimal native view depth for sub-millisecond cell binding
 */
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
    <View
      gestureRecognizers={gestures}
      layout={{
        height: ROW_HEIGHT,
        paddingHorizontal: 18,
        justifyContent: 'space-between',
      }}
      style={{ background: theme.surface }}
    >
      <View layout={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          layout={{ width: 38, height: 38, justifyContent: 'center', alignItems: 'center' }}
          style={{ background: ticker.badgeColor, cornerRadius: 11 }}
        >
          <Text fontSize={11} fontWeight="bold" color={0xffffffff} numberOfLines={1}>
            {ticker.symbol.slice(0, 4)}
          </Text>
        </View>

        <View layout={{ flex: 1, gap: 2 }}>
          <Text fontSize={14} fontWeight="bold" color={theme.ink} numberOfLines={1}>
            {`${ticker.symbol} · ${ticker.sector}`}
          </Text>
          <Text fontSize={12} color={theme.inkSecondary} numberOfLines={1}>
            {`${ticker.name} · ${ticker.volumeText}`}
          </Text>
        </View>

        <View layout={{ alignItems: 'flex-end', gap: 3 }}>
          <Text fontSize={15} fontWeight="semibold" color={theme.ink} numberOfLines={1}>
            {ticker.priceText}
          </Text>
          <View
            layout={{ paddingHorizontal: 8, paddingVertical: 2 }}
            style={{ background: deltaBg, cornerRadius: 6 }}
          >
            <Text fontSize={11} fontWeight="semibold" color={deltaColor} numberOfLines={1}>
              {ticker.changeText}
            </Text>
          </View>
        </View>
      </View>

      <View layout={{ height: 1, marginLeft: 50 }} style={{ background: theme.hairline }} />
    </View>
  )
}

function MarketsListScreen() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<MarketStackParams, 'MarketsList'>>()
  const [sector, setSector] = useState<'全部' | '科技' | '加密' | 'ETF'>('全部')
  const [scaleSize, setScaleSize] = useState<500 | 10000>(10000)
  const [liveFeed, setLiveFeed] = useState(false)
  const [sortDesc, setSortDesc] = useState(true)
  const [totalShown, setTotalShown] = useState(TOTAL_TICKERS)
  const ipoSeqRef = useRef(0)

  const catalogRef = useRef<TickerData[] | null>(null)
  if (catalogRef.current === null) {
    catalogRef.current = generateMarketCatalog(TOTAL_TICKERS)
  }

  const currentRowsRef = useRef<ListItem<MarketRows>[]>([])

  const [dataSource] = useState<ListDataSource<MarketRows>>(() => {
    const t0 = performance.now()
    const ds = createListDataSource<MarketRows>({
      isContentEqualByType: {
        header: (a, b) => a.data.title === b.data.title && a.data.countText === b.data.countText,
        ticker: (a, b) =>
          a.data.priceText === b.data.priceText && a.data.changeText === b.data.changeText,
      },
    })
    const initial = buildRowsFromCatalog(catalogRef.current!, '全部')
    currentRowsRef.current = initial
    ds.replaceData(initial, false)
    const dt = performance.now() - t0
    setTimeout(() => {
      setMarketBanner(`初始装载 10,000 支固定行高标的耗时 ${dt.toFixed(1)} ms`)
      recordPerfEvent('10K列表', '初始装载 10,000 行 (固定高)', dt)
    }, 0)
    return ds
  })

  const renderers = useMemo<ListRenderers<MarketRows>>(
    () => ({
      header: ({ item }) => (
        <View
          layout={{
            height: HEADER_HEIGHT,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 18,
          }}
          style={{ background: theme.canvas }}
        >
          <Text fontSize={12} fontWeight="semibold" color={theme.inkSecondary} numberOfLines={1}>
            {item.data.title}
          </Text>
          <Text fontSize={11} color={theme.inkTertiary} numberOfLines={1}>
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
    const sourceSlice = scaleSize === 500 ? catalogRef.current!.slice(0, 500) : catalogRef.current!
    const rows = buildRowsFromCatalog(sourceSlice, nextSector)
    currentRowsRef.current = rows
    dataSource.replaceData(rows, false)
    const dt = performance.now() - t0
    const count = rows.filter((r) => r.type === 'ticker').length
    setTotalShown(count)
    setMarketBanner(`切换「${nextSector}」(${count.toLocaleString()} 支) Diff 耗时 ${dt.toFixed(1)} ms`)
    recordPerfEvent('行情列表', `筛选「${nextSector}」${count}行`, dt)
  }

  const handleToggleScale = () => {
    const nextScale: 500 | 10000 = scaleSize === 10000 ? 500 : 10000
    setScaleSize(nextScale)
    const t0 = performance.now()
    const sourceSlice = nextScale === 500 ? catalogRef.current!.slice(0, 500) : catalogRef.current!
    const rows = buildRowsFromCatalog(sourceSlice, sector)
    currentRowsRef.current = rows
    dataSource.replaceData(rows, false)
    const dt = performance.now() - t0
    const count = rows.filter((r) => r.type === 'ticker').length
    setTotalShown(count)
    setMarketBanner(`切换规模至 ${nextScale === 500 ? '500行(商用)' : '10,000行(极限)'} · 耗时 ${dt.toFixed(1)} ms`)
    recordPerfEvent('行情列表', `切换规模至 ${count} 行`, dt)
  }

  const handleInsertIpo = () => {
    const t0 = performance.now()
    ipoSeqRef.current += 1
    const seq = ipoSeqRef.current
    const badgeColor = (AssetMonogramPalettes[seq % AssetMonogramPalettes.length] ?? AssetMonogramPalettes[0])[0]
    const tk = formatTicker(
      `ipo-${seq}`,
      `IPO${seq}`,
      `新股实时上市 #${seq}`,
      '科技',
      128 + seq * 7.5,
      12.4 + (seq % 15),
      '量 99.8M',
      badgeColor,
    )
    catalogRef.current!.unshift(tk)
    const newRow: ListItem<MarketRows, 'ticker'> = {
      type: 'ticker',
      key: tk.id,
      height: ROW_HEIGHT,
      data: tk,
    }
    currentRowsRef.current.splice(1, 0, newRow)
    dataSource.insertItem(1, newRow)
    const dt = performance.now() - t0
    setTotalShown((c) => c + 1)
    setMarketBanner(`顶部原生插入 IPO${seq} · 耗时 ${dt.toFixed(2)} ms`)
    recordPerfEvent('10K列表', `insertItem 顶部插入 IPO${seq}`, dt)
  }

  /**
   * Batches N row mutations into ONE single replaceData(next, false) call
   * instead of N animated updateItem snapshots (huge UIKit UICollectionView win!).
   */
  const patchTopRowsSingleCommit = (countToPatch: number, label: string, logToRecorder: boolean) => {
    const t0 = performance.now()
    const rows = currentRowsRef.current.slice()
    let updated = 0
    const limit = Math.min(32, rows.length)
    for (let i = 1; i < limit && updated < countToPatch; i++) {
      const row = rows[i]
      if (row && row.type === 'ticker') {
        const drift = (Math.random() - 0.45) * 4.2
        const nextPrice = Math.max(1, row.data.price + drift)
        const nextPct = Math.max(-19.9, Math.min(29.9, row.data.changePct + drift * 0.22))
        rows[i] = {
          ...row,
          data: formatTicker(
            row.data.id,
            row.data.symbol,
            row.data.name,
            row.data.sector,
            nextPrice,
            nextPct,
            row.data.volumeText,
            row.data.badgeColor,
          ),
        }
        updated += 1
      }
    }
    currentRowsRef.current = rows
    dataSource.replaceData(rows, false)
    const dt = performance.now() - t0
    setMarketBanner(`${label}（单次批量提交 ${updated} 行）· 耗时 ${dt.toFixed(1)} ms`)
    if (logToRecorder) {
      recordPerfEvent('10K列表', `单次合并刷新 ${updated} 行`, dt)
    }
  }

  const handleSortByGain = () => {
    const t0 = performance.now()
    const nextDesc = !sortDesc
    setSortDesc(nextDesc)
    const base = scaleSize === 500 ? catalogRef.current!.slice(0, 500) : catalogRef.current!
    const sorted = [...base].sort((a, b) =>
      nextDesc ? b.changePct - a.changePct : a.changePct - b.changePct,
    )
    if (scaleSize === 10000) catalogRef.current = sorted
    const rows = buildRowsFromCatalog(sorted, sector)
    currentRowsRef.current = rows
    dataSource.replaceData(rows, false)
    const dt = performance.now() - t0
    setMarketBanner(`${sorted.length.toLocaleString()} 条${nextDesc ? '涨幅降序' : '涨幅升序'} Diff 耗时 ${dt.toFixed(1)} ms`)
    recordPerfEvent('行情列表', `${sorted.length} 行全量排序 (${nextDesc ? '降序' : '升序'})`, dt)
  }

  useEffect(() => {
    if (!liveFeed) return
    const timer = setInterval(() => {
      patchTopRowsSingleCommit(8, '实时跳价运行中', false)
    }, 450)
    return () => clearInterval(timer)
  }, [liveFeed])

  const sectors: readonly ('全部' | '科技' | '加密' | 'ETF')[] = ['全部', '科技', '加密', 'ETF']

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: theme.canvas }}>
      <View layout={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, gap: 10 }}>
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View layout={{ gap: 2 }}>
            <Text fontSize={12} fontWeight="semibold" color={theme.inkSecondary}>
              {`GLOBAL MARKETS · ${totalShown.toLocaleString()} 支原生行`}
            </Text>
            <Text fontSize={28} fontWeight="bold" color={theme.ink}>
              全球行情
            </Text>
          </View>
          <FpsPill tag="markets" />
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
          <SpringButton
            label={scaleSize === 10000 ? '当前:10K' : '当前:500行'}
            variant="glass"
            compact
            onPress={handleToggleScale}
          />
        </View>

        <View layout={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <SpringButton label="+新股插入" variant="glass" compact onPress={handleInsertIpo} />
          <SpringButton
            label="批量刷新15行"
            variant="glass"
            compact
            onPress={() => patchTopRowsSingleCommit(15, '批量刷新', true)}
          />
          <SpringButton label={sortDesc ? '万行排序↓' : '万行排序↑'} variant="glass" compact onPress={handleSortByGain} />
          <SpringButton
            label={liveFeed ? '停止跳价' : '实时跳价'}
            active={liveFeed}
            compact
            onPress={() => setLiveFeed((v) => !v)}
          />
        </View>

        <MarketTelemetryBanner />
      </View>

      <List
        dataSource={dataSource}
        renderers={renderers}
        estimatedItemSize={ROW_HEIGHT}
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
        <View
          layout={{ width: 84, height: 84, justifyContent: 'center', alignItems: 'center' }}
          style={{ background: ticker.badgeColor, cornerRadius: 22 }}
        >
          <Text fontSize={20} fontWeight="bold" color={0xffffffff}>
            {ticker.symbol.slice(0, 4)}
          </Text>
        </View>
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
    </View>
  )
}

export function MarketsTabNavigator() {
  return (
    <MarketStack.Navigator initialRouteName="MarketsList" screenOptions={{ headerShown: false }}>
      <MarketStack.Screen name="MarketsList" component={MarketsListScreen} />
      <MarketStack.Screen name="TickerDetail" component={TickerDetailScreen} />
    </MarketStack.Navigator>
  )
}
