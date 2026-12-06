export const themes = ['signature', 'light', 'dark', 'command'] as const;
export type Theme = typeof themes[number];

export type Appearance = {
  theme: Theme;
  highContrast: boolean;
  reducedMotion: boolean;
};

export const defaultAppearance: Appearance = {
  theme: 'signature',
  highContrast: false,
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
      reducedMotion: value.reducedMotion === true,
    };
  } catch {
    return defaultAppearance;
  }
}
