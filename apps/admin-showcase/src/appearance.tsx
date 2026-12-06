import { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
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

export function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance>(() => {
    try {
      return parseAppearance(localStorage.getItem(appearanceStorageKey));
    } catch {
      return defaultAppearance;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    function applyTheme() {
      root.dataset.theme = appearance.theme === 'system' ? (preference.matches ? 'dark' : 'light') : appearance.theme;
    }
    applyTheme();
    if (appearance.theme === 'system') preference.addEventListener('change', applyTheme);
    return () => preference.removeEventListener('change', applyTheme);
  }, [appearance.theme]);

  useEffect(() => {
    document.documentElement.dataset.background = appearance.background;
    document.documentElement.dataset.contrast = appearance.highContrast ? 'high' : 'default';
    document.documentElement.dataset.motion = appearance.reducedMotion ? 'reduced' : 'default';
    try {
      if (appearance === defaultAppearance) return;
      localStorage.setItem(appearanceStorageKey, JSON.stringify(appearance));
    } catch {
      // The selected appearance remains active when storage is unavailable.
    }
  }, [appearance]);

  return { appearance, setAppearance };
}

export function AppearanceSettings({ locale, value, onChange }: {
  locale: Locale;
  value: Appearance;
  onChange: (value: Appearance) => void;
}) {
  return <NxCard className="appearance-controls">
    <div className="appearance-heading"><Palette size={18} aria-hidden="true" /><h2>{labels.title[locale]}</h2></div>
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
