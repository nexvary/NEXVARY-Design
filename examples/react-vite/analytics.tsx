import { useState } from 'react';
import { ChartCard, type ChartKind, type ChartLocale } from '@nexvary/charts';
import '@nexvary/charts/styles.css';

type Profile = { name: string; title: [string, string]; kind: ChartKind; readings: [number, number, number] };

const profiles: Profile[] = [
  { name: 'NEXVARY CX Cloud', title: ['Support response volume', 'حجم استجابات الدعم'], kind: 'bar', readings: [24, 31, 27] },
  { name: 'NEXVARY NRI', title: ['Research review activity', 'نشاط مراجعة الأبحاث'], kind: 'line', readings: [7, 11, 15] },
  { name: 'NEXVARY Mail Center', title: ['Message delivery volume', 'حجم تسليم الرسائل'], kind: 'area', readings: [84, 90, 87] },
  { name: 'NEXVARY Panel', title: ['Managed workspace requests', 'طلبات مساحات العمل المدارة'], kind: 'stacked', readings: [19, 25, 29] },
  { name: 'NEXVARY Web Platform', title: ['Publishing activity', 'نشاط النشر'], kind: 'donut', readings: [8, 13, 21] },
  { name: 'P-Urban', title: ['Urban project activity', 'نشاط المشاريع الحضرية'], kind: 'sparkline', readings: [11, 14, 18] },
];

export default function AnalyticsExample() {
  const [position, setPosition] = useState(0);
  const [locale, setLocale] = useState<ChartLocale>('en');
  const profile = profiles[position] ?? profiles[0]!;
  const arabic = locale === 'ar';
  const period = new Intl.NumberFormat(locale);
  return <section lang={locale} dir={arabic ? 'rtl' : 'ltr'} style={{ display: 'grid', gap: 'var(--nx-space-3)' }}>
    <label>{arabic ? 'نموذج المنتج' : 'Product profile'} <select value={position} onChange={(event) => setPosition(Number(event.target.value))}>
      {profiles.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
    </select></label>
    <label>{arabic ? 'اللغة' : 'Language'} <select value={locale} onChange={(event) => setLocale(event.target.value === 'ar' ? 'ar' : 'en')}>
      <option value="en">English</option><option value="ar">العربية</option>
    </select></label>
    <ChartCard title={profile.title[Number(arabic)]!} kind={profile.kind} locale={locale} dataset={{
      origin: 'simulated', state: 'ready', points: profile.readings.map((value, index) => ({
        id: String(index), label: period.format(index + 1), value,
        ...(profile.kind === 'stacked' ? { comparison: index + 3 } : {}),
      })),
    }} />
  </section>;
}
