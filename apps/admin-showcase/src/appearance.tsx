import { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
import { defaultAppearance, appearanceStorageKey, parseAppearance, themes, type Appearance, type Theme } from '../../../packages/tokens/preferences';
import { NxCard } from '../../../packages/ui/primitives';
import { l, type Locale } from './catalog';

const labels = {
  title: l('Appearance', 'المظهر'),
  theme: l('Theme', 'النمط'),
  contrast: l('High contrast', 'تباين عالٍ'),
  motion: l('Reduce motion', 'تقليل الحركة'),
};

const themeNames = {
  signature: l('NEXVARY Signature', 'هوية NEXVARY'),
  light: l('Enterprise Light', 'المؤسسي الفاتح'),
  dark: l('Enterprise Dark', 'المؤسسي الداكن'),
  command: l('Security Command', 'مركز قيادة الأمان'),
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
    document.documentElement.dataset.theme = appearance.theme;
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
