import { installation } from './installation';
import { useEffect, useState } from 'react';
import { Icon } from '@nexvary/icons';
import { defaultAppearance, appearanceStorageKey, parseAppearance, themes, backgrounds, type Appearance, type BackgroundLevel, type Theme } from '../../../packages/tokens/preferences';
import { NxCard } from '../../../packages/ui/primitives';
import { l, type Locale } from './catalog';

const labels = {
  title: l('Appearance', 'المظهر'),
  theme: l('Theme', 'النمط'),
  contrast: l('High contrast', 'تباين عالٍ'),
  motion: l('Reduce motion', 'تقليل الحركة'),
  background: l('Background intensity', 'شدة الخلفية'),
};

const themeNames = {
  signature: l('NEXVARY Signature', 'هوية NEXVARY'),
  light: l('Enterprise Light', 'المؤسسي الفاتح'),
  dark: l('Enterprise Dark', 'المؤسسي الداكن'),
  command: l('Security Command', 'مركز قيادة الأمان'),
  system: l('System appearance', 'مظهر النظام'),
};

const backgroundNames = {
  off: l('Off', 'إيقاف'),
  subtle: l('Subtle', 'هادئة'),
  strong: l('Strong', 'بارزة'),
};

export function readAppearance(): Appearance {
  const theme = new URLSearchParams(location.search).get('theme');
  let stored = installation ? { ...defaultAppearance, theme: installation.theme } : defaultAppearance;
  try {
    const raw = localStorage.getItem(appearanceStorageKey);
    if (raw) stored = parseAppearance(raw);
  } catch {
    // Storage access can be disabled by the browser.
  }
  return theme === 'light' || theme === 'dark' ? { ...stored, theme } : stored;
}

export function applyAppearance(
  appearance: Appearance,
  prefersDark = matchMedia('(prefers-color-scheme: dark)').matches,
  prefersContrast = matchMedia('(prefers-contrast: more)').matches,
) {
  const { dataset } = document.documentElement;
  dataset.theme = appearance.theme === 'system' ? (prefersDark ? 'dark' : 'light') : appearance.theme;
  dataset.background = appearance.background;
  dataset.contrast = appearance.highContrast || prefersContrast ? 'high' : 'default';
  dataset.motion = appearance.reducedMotion ? 'reduced' : 'default';
}

export function useAppearance() {
  const [appearance, setAppearance] = useState(readAppearance);

  useEffect(() => {
    const preference = matchMedia('(prefers-color-scheme: dark)');
    const contrast = matchMedia('(prefers-contrast: more)');
    const apply = () => applyAppearance(appearance, preference.matches, contrast.matches);
    apply();
    if (appearance.theme === 'system') preference.addEventListener('change', apply);
    contrast.addEventListener('change', apply);
    try {
      if (appearance !== defaultAppearance) localStorage.setItem(appearanceStorageKey, JSON.stringify(appearance));
      const url = new URL(location.href);
      if (['light', 'dark'].includes(url.searchParams.get('theme') ?? '')) {
        url.searchParams.delete('theme');
        history.replaceState(history.state, '', url);
      }
    } catch {
      // The selected appearance remains active when storage is unavailable.
    }
    return () => {
      preference.removeEventListener('change', apply);
      contrast.removeEventListener('change', apply);
    };
  }, [appearance]);

  return { appearance, setAppearance };
}

export function AppearanceSettings({ locale, value, onChange }: {
  locale: Locale;
  value: Appearance;
  onChange: (value: Appearance) => void;
}) {
  return <NxCard className="appearance-controls">
    <div className="appearance-heading"><Icon name="palette" size={18} /><h2>{labels.title[locale]}</h2></div>
    <div className="appearance-options">
      <label>{labels.background[locale]}<select value={value.background}
        onChange={(event) => onChange({ ...value, background: event.target.value as BackgroundLevel })}>
        {backgrounds.map((level) => <option key={level} value={level}>{backgroundNames[level][locale]}</option>)}
      </select></label>
      <label>{labels.theme[locale]}<select value={value.theme}
        onChange={(event) => onChange({ ...value, theme: event.target.value as Theme })}>
        {themes.map((theme) => <option key={theme} value={theme}>{themeNames[theme][locale]}</option>)}
      </select></label>
      <label><input type="checkbox" checked={value.highContrast}
        onChange={(event) => onChange({ ...value, highContrast: event.target.checked })} />
        {labels.contrast[locale]}</label>
      <label><input type="checkbox" checked={value.reducedMotion}
        onChange={(event) => onChange({ ...value, reducedMotion: event.target.checked })} />
        {labels.motion[locale]}</label>
    </div>
  </NxCard>;
}
