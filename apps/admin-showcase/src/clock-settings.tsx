import { installation } from './installation';
import { useState } from 'react';
import { defaultClock, validTimeZone, type ClockOptions } from '../../../packages/admin/digital-clock';
import { NxCard } from '../../../packages/ui/primitives';
import { l, type Locale } from './catalog';

const key = 'nx-showcase-clock';
const text = {
  clock: l('Clock', 'الساعة'),
  visible: l('Show clock', 'اعرض الساعة'),
  seconds: l('Show seconds', 'اعرض الثواني'),
  date: l('Show date', 'اعرض التاريخ'),
  format: l('Time format', 'صيغة الوقت'),
  zone: l('Clock time zone', 'المنطقة الزمنية للساعة'),
  device: l('Device time zone', 'المنطقة الزمنية للجهاز'),
  twelve: l('12 hours', '١٢ ساعة'),
  twentyFour: l('24 hours', '٢٤ ساعة'),
};

function readClock(): ClockOptions {
  const defaults = installation ? { ...defaultClock, ...installation.clock } : defaultClock;
  try {
    const value: Partial<ClockOptions> | null = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!value) return defaults;
    return {
      visible: value.visible !== false,
      hourCycle: value.hourCycle === 'h12' ? 'h12' : 'h23',
      timeZone: typeof value.timeZone === 'string' && validTimeZone(value.timeZone) ? value.timeZone : '',
      showSeconds: value.showSeconds !== false,
      showDate: value.showDate !== false,
    };
  } catch {
    return defaults;
  }
}

export function useClockSettings() {
  const [clock, setClock] = useState(readClock);
  function updateClock(options: ClockOptions) {
    setClock(options);
    try {
      localStorage.setItem(key, JSON.stringify(options));
    } catch {
      // Keep the active session's preferences when storage is unavailable.
    }
  }
  return { clock, updateClock };
}

export function ClockSettings({ locale, value, onChange }: {
  locale: Locale;
  value: ClockOptions;
  onChange: (options: ClockOptions) => void;
}) {
  const zones = new Set(['UTC', 'Africa/Cairo', 'Europe/London', 'America/New_York', 'Asia/Dubai']);
  if (value.timeZone) zones.add(value.timeZone);

  return <NxCard className="appearance-controls">
    <h2>{text.clock[locale]}</h2>
    <div className="appearance-options">
      <label><input type="checkbox" checked={value.visible} onChange={(event) => onChange({ ...value, visible: event.target.checked })} />{text.visible[locale]}</label>
      <label><input type="checkbox" checked={value.showSeconds} onChange={(event) => onChange({ ...value, showSeconds: event.target.checked })} />{text.seconds[locale]}</label>
      <label><input type="checkbox" checked={value.showDate} onChange={(event) => onChange({ ...value, showDate: event.target.checked })} />{text.date[locale]}</label>
      <label>{text.format[locale]}<select value={value.hourCycle} onChange={(event) => onChange({ ...value, hourCycle: event.target.value === 'h12' ? 'h12' : 'h23' })}>
        <option value="h12">{text.twelve[locale]}</option><option value="h23">{text.twentyFour[locale]}</option>
      </select></label>
      <label>{text.zone[locale]}<select value={value.timeZone} onChange={(event) => onChange({ ...value, timeZone: event.target.value })}>
        <option value="">{text.device[locale]}</option>
        {[...zones].map((zone) => <option key={zone} value={zone} dir="ltr">{zone}</option>)}
      </select></label>
    </div>
  </NxCard>;
}
