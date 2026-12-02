import { useColorScheme } from 'nitro-ui-renderer'

export interface ThemeTokens {
  isDark: boolean
  canvas: number
  surface: number
  surfaceElevated: number
  surfaceMuted: number
  hairline: number
  ink: number
  inkSecondary: number
  inkTertiary: number
  action: number
  actionSoft: number
  gain: number
  gainSoft: number
  loss: number
  lossSoft: number
  gold: number
  goldSoft: number
  glassFallback: number
  white: number
  obsidianTop: number
  obsidianBottom: number
}

export const LightTheme: ThemeTokens = {
  isDark: false,
  canvas: 0xf5f5f7ff,
  surface: 0xffffffff,
  surfaceElevated: 0xffffffff,
  surfaceMuted: 0xededf0ff,
  hairline: 0xe5e5eaff,
  ink: 0x1d1d1fff,
  inkSecondary: 0x6e6e73ff,
  inkTertiary: 0x86868bff,
  action: 0x0071e3ff,
  actionSoft: 0x0071e318,
  gain: 0x15803dff,
  gainSoft: 0x16a34a1a,
  loss: 0xdc2626ff,
  lossSoft: 0xdc262618,
  gold: 0xa16207ff,
  goldSoft: 0xa1620718,
  glassFallback: 0xffffffe0,
  white: 0xffffffff,
  obsidianTop: 0x1c1917ff,
  obsidianBottom: 0x292524ff,
}

export const DarkTheme: ThemeTokens = {
  isDark: true,
  canvas: 0x000000ff,
  surface: 0x141416ff,
  surfaceElevated: 0x1c1c1eff,
  surfaceMuted: 0x242428ff,
  hairline: 0x2c2c30ff,
  ink: 0xf5f5f7ff,
  inkSecondary: 0x98989dff,
  inkTertiary: 0x636366ff,
  action: 0x2997ffff,
  actionSoft: 0x2997ff24,
  gain: 0x30d158ff,
  gainSoft: 0x30d15822,
  loss: 0xff453aff,
  lossSoft: 0xff453a22,
  gold: 0xd97706ff,
  goldSoft: 0xd9770626,
  glassFallback: 0x1c1c1ee6,
  white: 0xffffffff,
  obsidianTop: 0x1c1c1fff,
  obsidianBottom: 0x0c0c0eff,
}

export function useTheme(): ThemeTokens {
  const scheme = useColorScheme()
  return scheme === 'dark' ? DarkTheme : LightTheme
}

/** Refined institutional asset badge palettes */
export const AssetMonogramPalettes: readonly [number, number][] = [
  [0x1d1d1fff, 0x3a3a3cff],
  [0x0071e3ff, 0x0a84ffff],
  [0x0f766eff, 0x14b8a6ff],
  [0x92400eff, 0xd97706ff],
  [0x3730a3ff, 0x6366f1ff],
  [0x9f1239ff, 0xe11d48ff],
]
