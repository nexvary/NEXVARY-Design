export const themes = ['signature', 'light', 'dark', 'command', 'system'] as const;
export type Theme = typeof themes[number];

export const backgrounds = ['off', 'subtle', 'strong'] as const;
export type BackgroundLevel = typeof backgrounds[number];

export type Appearance = {
  theme: Theme;
  highContrast: boolean;
  background: BackgroundLevel;
  reducedMotion: boolean;
};

export const defaultAppearance: Appearance = {
  theme: 'signature',
  highContrast: false,
  background: 'subtle',
  reducedMotion: false,
};

export const appearanceStorageKey = 'nx-showcase-appearance';

export const breakpoints = { compact: 560, sidebar: 850, dashboard: 1120 } as const;

export function parseAppearance(raw: string | null): Appearance {
  if (!raw) return defaultAppearance;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return defaultAppearance;
    const value = parsed as Partial<Appearance>;
    return {
      theme: themes.find((theme) => theme === value.theme) ?? defaultAppearance.theme,
      highContrast: value.highContrast === true,
      background: backgrounds.find((level) => level === value.background) ?? defaultAppearance.background,
      reducedMotion: value.reducedMotion === true,
    };
  } catch {
    return defaultAppearance;
  }
}
