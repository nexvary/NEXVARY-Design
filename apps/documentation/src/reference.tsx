import { useEffect, useMemo, useState } from 'react';
import { AdminIcon, Icon, adminIconNames, iconNames } from '@nexvary/icons';
import { CodeViewer, CopyButton, Tabs } from '../../../packages/ui/index';
import { AdminTemplate, type TemplateService } from '../../../packages/admin/templates/template';
import { NxCard } from '../../../packages/ui/primitives';
import { direction, type Locale } from '../../../packages/i18n/index';
import { themes, type Theme } from '../../../packages/tokens/preferences';
import packageMetadata from '../../../package.json';
import '../../../packages/ui/components.css';

const words = {
  en: {
    catalog: 'Examples', design: 'Tokens and icons', examples: 'Integration', guide: 'Accessibility and migration',
    components: 'Component preview', tables: 'Data tables', charts: 'Charts and metrics', templates: 'Administrative templates',
    identity: 'Identity workflows', updates: 'Update center', search: 'Filter icons', tokens: 'Design tokens', icons: 'Icon gallery',
    theme: 'Preview theme', width: 'Preview width', phone: 'Mobile', tablet: 'Tablet', desktop: 'Desktop',
    dir: 'Preview direction', sample: 'Workspace example', compact: 'Review account settings', action: 'View details',
    install: 'Build local packages', react: 'React and Vite', rest: 'React and REST', inertia: 'Laravel and Inertia',
    copy: 'Copy code', copied: 'Code copied.', failed: 'Clipboard unavailable. Select the code to copy it.',
    usage: 'Use source packages or verified local tarballs. React 19 and Node.js 22.12 or newer.',
    access: 'Use visible labels, restore focus after dialogs, and test keyboard and assistive technology in both directions.',
    migration: 'Choose a single screen, map host capabilities and routes, compare both locales, and keep the previous deployment artifact available.',
    families: 'Component families', forms: 'Form fields and validation', overlays: 'Dialogs and menus', feedback: 'Feedback and status',
    navigation: 'Navigation and shell', diagnostics: 'Security diagnostics', dashboard: 'Dashboard scenario',
    operations: 'Operations workspace', supportDesk: 'Support workspace', accessLimits: 'A manual Orca review sampled keyboard focus, Arabic and English navigation, announcements, and chart tables. Check your product with its target assistive technologies.',
    migrationChecks: 'Rehearse the signed 0.0.0 to 0.0.1 package migration, reject the failed 0.0.2 fixture, then verify the previous active version.',
    version: 'Design system version', directionLtr: 'Left to right', directionRtl: 'Right to left',
  },
  ar: {
    catalog: 'الأمثلة', design: 'الرموز والأيقونات', examples: 'التكامل', guide: 'الإتاحة والانتقال',
    components: 'معاينة المكونات', tables: 'جداول البيانات', charts: 'الرسوم والمؤشرات', templates: 'القوالب الإدارية',
    identity: 'مسارات الهوية', updates: 'مركز التحديثات', search: 'صفِّ الأيقونات', tokens: 'رموز التصميم', icons: 'معرض الأيقونات',
    theme: 'معاينة النمط', width: 'عرض المعاينة', phone: 'هاتف', tablet: 'جهاز لوحي', desktop: 'حاسوب',
    dir: 'اتجاه المعاينة', sample: 'مثال مساحة عمل', compact: 'راجع إعدادات الحساب', action: 'اعرض التفاصيل',
    install: 'ابنِ الحزم محليًا', react: 'React وVite', rest: 'React وREST', inertia: 'Laravel وInertia',
    copy: 'انسخ الكود', copied: 'تم نسخ الكود.', failed: 'الحافظة غير متاحة. يمكنك تحديد الكود لنسخه.',
    usage: 'استخدم الحزم المصدرية أو ملفات الحزم المحلية المتحقق منها. React 19 وNode.js 22.12 أو أحدث.',
    access: 'استخدم تسميات مرئية واستعد التركيز بعد النوافذ، واختبر لوحة المفاتيح والتقنيات المساعدة في الاتجاهين.',
    migration: 'ابدأ بشاشة واحدة وعيّن الصلاحيات والمسارات في التطبيق المضيف. قارن اللغتين واحتفظ بنسخة النشر السابقة للاستعادة.',
    families: 'عائلات المكونات', forms: 'حقول النماذج والتحقق', overlays: 'النوافذ والقوائم', feedback: 'الملاحظات والحالات',
    navigation: 'التنقل وهيكل اللوحة', diagnostics: 'التشخيص الأمني', dashboard: 'سيناريو لوحة المعلومات',
    operations: 'مساحة العمليات', supportDesk: 'مساحة الدعم', accessLimits: 'شملت المراجعة اليدوية بقارئ الشاشة Orca التركيز بلوحة المفاتيح والتنقل بالعربية والإنجليزية والإعلانات وجداول الرسوم. اختبر منتجك بالتقنيات المساعدة التي يستخدمها جمهورك.',
    migrationChecks: 'جرّب الانتقال الموقّع من 0.0.0 إلى 0.0.1، وارفض حالة الفشل 0.0.2، ثم تحقّق من عودة الإصدار النشط السابق.',
    version: 'إصدار نظام التصميم', directionLtr: 'من اليسار إلى اليمين', directionRtl: 'من اليمين إلى اليسار',
  },
};
const themeOptions = {
  signature: ['NEXVARY Signature', 'هوية NEXVARY'],
  light: ['Enterprise Light', 'المؤسسي الفاتح'],
  dark: ['Enterprise Dark', 'المؤسسي الداكن'],
  command: ['Security Command', 'مركز قيادة الأمان'],
  system: ['System appearance', 'مظهر النظام'],
};
const tokens = ['--nx-background', '--nx-panel', '--nx-text', '--nx-muted', '--nx-accent-foreground', '--nx-positive',
  '--nx-warning', '--nx-critical', '--nx-radius', '--nx-space-4', '--nx-motion-fast', '--nx-focus'];
const widthChoices = { phone: 360, tablet: 768, desktop: 1120 } as const;
const commands = 'npm ci\nnpm run build:packages\nnpm run verify:consumers';
const migrationCommands = 'npm run build:packages\nnpm run verify:updates';

export function DocumentationPreview({ locale, theme, onTheme }: { locale: Locale; theme: Theme; onTheme: (theme: Theme) => void }) {
  const t = words[locale];
  const [width, setWidth] = useState<keyof typeof widthChoices>('desktop');
  const [previewDir, setPreviewDir] = useState(direction(locale));
  const [filter, setFilter] = useState('');
  const [scenario, setScenario] = useState<'operations' | 'supportDesk'>('operations');
  const project = t[scenario];
  const dashboard = useMemo<TemplateService>(() => ({
    mode: 'example', scopeKey: scenario,
    async fetch(_template, signal) {
      signal.throwIfAborted();
      return { sourceLabel: project, records: [{ id: scenario, label: project, context: project, status: 'ready',
        facts: { project, health: scenario === 'operations' ? 'active' : 'degraded' } }] };
    },
  }), [project, scenario]);
  const [values, setValues] = useState<Record<string, string>>({});
  const families = [
    { href: '#components', label: t.forms }, { href: '#components', label: t.overlays }, { href: '#components', label: t.feedback },
    { href: '#overview', label: t.navigation }, { href: '#tables', label: t.tables }, { href: '#charts', label: t.charts },
    { href: '#templates', label: t.templates }, { href: '#identity-preview', label: t.identity },
    { href: '#update-preview', label: t.updates }, { href: '#diagnostics', label: t.diagnostics },
  ];

  useEffect(() => {
    const root = document.documentElement;
    function readTokens() {
      const style = getComputedStyle(root);
      setValues(Object.fromEntries(tokens.map((name) => [name, style.getPropertyValue(name).trim()])));
    }
    readTokens();
    const observer = new MutationObserver(readTokens);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-contrast', 'data-motion'] });
    return () => observer.disconnect();
  }, []);

  return <Tabs label={t.catalog} dir={direction(locale)} sections={[
    { id: 'catalog', label: t.catalog, content: <div className="nx-docs">
      <div className="nx-chart-controls">
        <label>{t.theme} <select value={theme} onChange={(event) => onTheme(event.target.value as Theme)}>
          {themes.map((entry) => <option value={entry} key={entry}>{themeOptions[entry][locale === 'ar' ? 1 : 0]}</option>)}
        </select></label>
        <label>{t.width} <select value={width} onChange={(event) => setWidth(event.target.value as typeof width)}>
          {Object.keys(widthChoices).map((key) => <option key={key} value={key}>{t[key as keyof typeof widthChoices]}</option>)}
        </select></label>
        <label>{t.dir} <select value={previewDir} onChange={(event) => setPreviewDir(event.target.value === 'rtl' ? 'rtl' : 'ltr')}>
          <option value="ltr">{t.directionLtr}</option><option value="rtl">{t.directionRtl}</option>
        </select></label>
      </div>
      <div className="nx-docs-frame" data-preview-width={widthChoices[width]} dir={previewDir} style={{ maxInlineSize: widthChoices[width] }}>
        <NxCard className="nx-template-card"><h2>{t.sample}</h2><p className="description">{t.compact}</p>
          <a className="text-link" href="#settings">{t.action}</a></NxCard>
      </div>
      <nav aria-label={t.families}><ul className="nx-docs-links">{families.map(({ href, label }) =>
        <li key={label}><a className="icon-button" href={href}>{label}</a></li>)}</ul></nav>
      <label>{t.dashboard} <select value={scenario} onChange={(event) => setScenario(event.target.value as typeof scenario)}>
        <option value="operations">{t.operations}</option><option value="supportDesk">{t.supportDesk}</option>
      </select></label>
      <AdminTemplate template="dashboard" locale={locale} service={dashboard} />
    </div> },
    { id: 'design', label: t.design, content: <div className="nx-docs">
      <NxCard className="nx-template-card">
        <h2>{t.tokens}</h2>
        <dl className="developer-details">{tokens.map((name) => <div key={name}><dt><bdi>{name}</bdi></dt><dd><bdi>{values[name]}</bdi></dd></div>)}</dl>
      </NxCard>
      <NxCard className="nx-template-card">
        <h2>{t.icons}</h2>
        <input aria-label={t.search} type="search" value={filter} onChange={(event) => setFilter(event.target.value)} />
        <ul className="nx-icon-gallery">{iconNames.filter((name) => name.includes(filter.trim().toLowerCase())).map((name) =>
          <li key={name}><Icon name={name} size={26} /><bdi>{name}</bdi></li>)}
          {filter.trim() && adminIconNames.filter((name) => name.includes(filter.trim().toLowerCase()) &&
            !iconNames.some((icon) => icon === name)).map((name) =>
            <li key={name}><AdminIcon name={name} size={26} /><bdi>{name}</bdi></li>)}
        </ul>
      </NxCard>
    </div> },
    { id: 'examples', label: t.examples, content: <div className="nx-docs">
      <NxCard className="nx-template-card">
        <h2>{t.install}</h2><p>{t.usage}</p><CodeViewer code={commands} label={t.install} />
        <CopyButton value={commands} copy={t.copy} success={t.copied} failure={t.failed} />
        <ul className="nx-docs-links">{[
          ['react-vite', t.react], ['react-rest', t.rest], ['laravel-inertia', t.inertia],
        ].map(([path, label]) => <li key={path}><a className="text-link" href={`https://github.com/nexvary/NEXVARY-Design/tree/engineering/p10-product-integration/examples/${path}`}
          target="_blank" rel="noopener noreferrer">{label}</a></li>)}</ul>
      </NxCard>
    </div> },
    { id: 'guide', label: t.guide, content: <NxCard className="nx-template-card">
      <h2>{t.guide}</h2><p>{t.access}</p><p>{t.accessLimits}</p><p>{t.migration}</p><p>{t.migrationChecks}</p>
      <CodeViewer code={migrationCommands} label={t.guide} /><p>{t.version} <bdi>{packageMetadata.version}</bdi></p>
    </NxCard> },
  ]} />;
}
