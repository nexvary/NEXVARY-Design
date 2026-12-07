import { installation } from './installation';
import { lazy, Suspense, useEffect, useState } from 'react';
import { nexvaryCompany } from '../../../packages/identity/company';
import { asLocale, direction, normalizeSearch } from '../../../packages/i18n/index';
import { NxDigitalClock } from '../../../packages/admin/digital-clock';
import { AdminShell, type AdminGroup } from '../../../packages/admin/shell';
import { AdminIcon, Icon, type AdminIconName } from '@nexvary/icons';
import { MetricTile, NxCard, StatusBadge } from '../../../packages/ui/primitives';
import { groups, l, pageIds, pages, type Locale, type Localized } from './catalog';
import { Overview } from './overview';
import { ClockSettings, useClockSettings } from './clock-settings';
import packageMetadata from '../../../package.json';

const DocumentationPreview = lazy(() => import('../../documentation/src/reference')
  .then(({ DocumentationPreview }) => ({ default: DocumentationPreview })));

const UpdatePreview = lazy(() => import('./update-preview')
  .then(({ UpdatePreview }) => ({ default: UpdatePreview })));

const TemplatePreview = lazy(() => import('./template-preview')
  .then(({ TemplatePreview }) => ({ default: TemplatePreview })));

const IdentityPreview = lazy(() => import('./identity-preview')
  .then(({ IdentityPreview }) => ({ default: IdentityPreview })));

const ChartPreview = lazy(() => import('./chart-preview')
  .then(({ ChartPreview }) => ({ default: ChartPreview })));

const TablePreview = lazy(() => import('./table-preview')
  .then(({ TablePreview }) => ({ default: TablePreview })));

const ComponentPreview = lazy(() => import('./component-preview')
  .then(({ ComponentPreview }) => ({ default: ComponentPreview })));

const SecurityDiagnostics = lazy(() => import('../../../packages/security-diagnostics/diagnostics')
  .then(({ SecurityDiagnostics }) => ({ default: SecurityDiagnostics })));

const DeveloperAbout = lazy(() => import('../../../packages/identity/developer-about')
  .then(({ DeveloperAbout }) => ({ default: DeveloperAbout })));
import { AppearanceSettings, useAppearance } from './appearance';
import { ToolbarControls, type ConsoleContext } from './toolbar';

const redirectIcons = Object.entries(import.meta.glob<string>(
  '../../../packages/icons/assets/redirects/redirect-*.svg', { eager: true, query: '?url', import: 'default' },
));

function readPage(): AdminIconName {
  const hash = window.location.hash.slice(1).split('/')[0];
  return pageIds.find((page) => page === hash) ?? 'overview';
}

function readLocale(): Locale {
  try {
    return asLocale(window.localStorage.getItem('nx-showcase-locale') ?? installation?.locale);
  } catch {
    return installation?.locale ?? 'en';
  }
}

const text = {
  product: l('Owner console', 'لوحة المالك'),
  demo: l('Demo workspace', 'مساحة عمل تجريبية'),
  navigation: l('Navigation', 'التنقل'),
  close: l('Close', 'إغلاق'),
  skip: l('Skip to content', 'انتقل إلى المحتوى'),
  simulated: l('Simulated data', 'بيانات محاكية'),
  find: l('Search navigation', 'ابحث في التنقل'),
  noLinks: l('No matching destinations.', 'لا توجد وجهات مطابقة.'),
  collapse: l('Compact sidebar', 'القائمة الجانبية المدمجة'),
  breadcrumb: l('Breadcrumb', 'مسار التنقل'),
  threeReviews: l('3 sample reviews', '٣ مراجعات تجريبية'),
  sample: l('Example records', 'سجلات تجريبية'),
  record: l('Record', 'السجل'),
  context: l('Context', 'السياق'),
  state: l('Status', 'الحالة'),
  filter: l('Search records', 'ابحث في السجلات'),
  empty: l('No records match your search.', 'لا توجد سجلات تطابق بحثك.'),
  demoAuth: l('This preview uses a fictional account and sends no credentials.', 'تستخدم المعاينة حسابًا وهميًا ولا ترسل بيانات اعتماد.'),
  preview: l('Preview next step', 'عاين الخطوة التالية'),
  previewed: l('Preview complete. No account operation was performed.', 'اكتملت المعاينة دون إجراء أي عملية على الحساب.'),
  signIn: l('Account', 'الحساب'),
  secret: l('Sample password', 'كلمة مرور تجريبية'),
  code: l('Sample verification code', 'رمز تحقق تجريبي'),
  device: l('Demo security key', 'مفتاح أمان تجريبي'),
  current: l('Current language', 'اللغة الحالية'),
  target: l('Workspace', 'مساحة العمل'),
  icons: l('Licensed redirect icons', 'أيقونات إعادة التوجيه المرخّصة'),
  sources: l('Reporting sources', 'مصادر الإبلاغ'),
  monitored: l('Sample monitoring only', 'مراقبة تجريبية فقط'),
};

export function App() {
  const [locale, setLocale] = useState<Locale>(readLocale);
  const [active, setActive] = useState<AdminIconName>(readPage);
  const { appearance, setAppearance } = useAppearance();
  const { clock, updateClock } = useClockSettings();
  const [context, setContext] = useState<ConsoleContext>({ org: 'ops', workspace: 'owner' });
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem('nx-showcase-sidebar') === 'compact'; }
    catch { return false; }
  });

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { window.localStorage.setItem('nx-showcase-sidebar', next ? 'compact' : 'expanded'); }
    catch { /* Keep the local display choice even when storage is unavailable. */ }
  }
  const t = (label: Localized) => label[locale];
  const page = pages[active];

  useEffect(() => {
    const restore = () => setActive(readPage());
    window.addEventListener('hashchange', restore);
    return () => window.removeEventListener('hashchange', restore);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction(locale);
    try {
      window.localStorage.setItem('nx-showcase-locale', locale);
    } catch {
      // The selected language works for this session when storage is unavailable.
    }
  }, [locale]);

  useEffect(() => {
    document.title = `${page.title[locale]} | NEXVARY Design`;
  }, [locale, page.title]);

  const permissionKeys = context.workspace === 'owner' ? new Set(['support.read']) : new Set<string>();
  const languageValue = new Intl.NumberFormat(locale).format(3);
  const makeLink = (id: AdminIconName) => ({
    id, label: t(pages[id].title), href: `#${id}`, icon: <AdminIcon name={id} />,
    requires: id === 'support' ? 'support.read' : undefined,
    badge: id === 'command' ? { value: languageValue, label: t(text.threeReviews) } : undefined,
  });
  const navigation: AdminGroup[] = (Object.keys(groups) as Array<keyof typeof groups>).map((group) => ({
    label: t(groups[group]),
    links: pageIds.filter((id) => pages[id].group === group && !['updates', 'rollback'].includes(id)).map((id) =>
      id === 'deployments' ? { ...makeLink(id), children: [makeLink('updates'), makeLink('rollback')] } : makeLink(id)),
  }));

  function navigate(id: string) {
    const next = pageIds.find((candidate) => candidate === id);
    if (!next) return;
    window.location.hash = next;
    setActive(next);
  }

  return <AdminShell
    brand={<div className="brand">
      <span className="brand-symbol" aria-hidden="true">N</span>
      <span className="brand-label"><b>NEXVARY</b><small>{t(text.product)}</small></span>
    </div>}
    groups={navigation}
    navigation={{ active, navigate }}
    permissions={permissionKeys}
    collapsible={{ collapsed, label: t(text.collapse), toggle: toggleSidebar }}
    command={{ open: t(text.find), query: t(text.find), empty: t(text.noLinks), close: t(text.close) }}
    title={t(page.title)}
    navigationLabel={t(text.navigation)}
    closeLabel={t(text.close)}
    skipLabel={t(text.skip)}
    clock={clock.visible ? <NxDigitalClock locale={locale} options={clock} /> : undefined}
    actions={<>
      <ToolbarControls locale={locale} context={context} onContext={setContext} appearance={appearance} onAppearance={setAppearance}
        extraSettings={<ClockSettings locale={locale} value={clock} onChange={updateClock} />} />
      <button type="button" className="locale-button"
        lang={locale === 'en' ? 'ar' : 'en'}
        onClick={() => setLocale(locale === 'en' ? 'ar' : 'en')}>
        <Icon name="language" size={17} />
        {locale === 'en' ? 'العربية' : 'English'}
      </button>
    </>}
    footer={<div className="sidebar-footer">
      <StatusBadge>{t(text.simulated)}</StatusBadge>
    </div>}
  >
    <div className="page-heading">
      <div>
        <nav className="page-location" aria-label={t(text.breadcrumb)}><span>{t(groups[page.group])}</span><Icon name="chevron-right" size={14} /><span aria-current="page">{t(page.title)}</span></nav>
        <h1>{t(page.title)}</h1>
        <p className="description">{t(page.description)}</p>
      </div>
      {!['developer', 'diagnostics', 'charts', 'identity-preview', 'templates', 'update-preview', 'documentation'].includes(active) && <StatusBadge>{t(text.simulated)}</StatusBadge>}
    </div>
    {active === 'settings' && <AppearanceSettings locale={locale} value={appearance} onChange={setAppearance} />}
    {active === 'documentation' ? <Suspense fallback={null}>
      <DocumentationPreview locale={locale} theme={appearance.theme} onTheme={(theme) => setAppearance({ ...appearance, theme })} />
    </Suspense>
      : active === 'update-preview' ? <Suspense fallback={null}><UpdatePreview locale={locale} /></Suspense>
      : active === 'templates' ? <Suspense fallback={null}><TemplatePreview locale={locale} /></Suspense>
      : active === 'identity-preview' ? <Suspense fallback={null}><IdentityPreview locale={locale} /></Suspense>
      : active === 'charts' ? <Suspense fallback={null}><ChartPreview locale={locale} /></Suspense>
      : active === 'tables' ? <Suspense fallback={null}><TablePreview locale={locale} /></Suspense>
      : active === 'components' ? <Suspense fallback={null}><ComponentPreview locale={locale} /></Suspense>
      : active === 'diagnostics' ? <Suspense fallback={null}><SecurityDiagnostics locale={locale} adapters={installation?.diagnostics} categoryExamples={Boolean(installation)} /></Suspense>
      : active === 'developer' ? <Suspense fallback={null}>
      <DeveloperAbout locale={locale} product={{
        name: 'NEXVARY Design',
        version: packageMetadata.version,
        designVersion: packageMetadata.version,
        approvedLogo: {
          src: `${import.meta.env.BASE_URL}${nexvaryCompany.seal.path}`,
          alt: nexvaryCompany.seal.alt[locale],
        },
        licenseText: locale === 'ar' ? 'حقوق المواد والأصول محفوظة لأصحابها وفق إشعارات الترخيص المرفقة.' :
          'Rights remain with the respective owners under the accompanying license notices.',
      }} />
    </Suspense> : active === 'overview' ? <Overview locale={locale} /> : <PageContent key={active} id={active} locale={locale} />}
  </AdminShell>;
}

function PageContent({ id, locale }: { id: Exclude<AdminIconName, 'overview'>; locale: Locale }) {
  const [query, setQuery] = useState('');
  const [previewed, setPreviewed] = useState(false);
  const t = (label: Localized) => label[locale];
  const page = pages[id];
  const search = normalizeSearch(query, locale);
  const results = page.rows.filter(({ name, detail, status }) =>
    normalizeSearch(`${t(name)} ${t(detail)} ${t(status)}`, locale).includes(search));

  if (page.group === 'authentication') {
    return <NxCard className="auth-preview">
      <span className="metric-icon"><AdminIcon name={id} size={22} /></span>
      <h2>{t(page.title)}</h2>
      <p className="description">{t(text.demoAuth)}</p>
      {id === 'login' && <label>{t(text.signIn)}<input readOnly dir="ltr" value="owner@example.invalid" /></label>}
      {id === 'login' || id === 'password' ? <label>{t(text.secret)}
        <input readOnly type="password" dir="ltr" value="demo-only" />
      </label> : null}
      {id === 'mfa' && <label>{t(text.code)}<input readOnly dir="ltr" value="010101" /></label>}
      {id === 'passkeys' && <p><AdminIcon name="passkeys" /> {t(text.device)}</p>}
      <button type="button" className="primary-button" onClick={() => setPreviewed(true)}>{t(text.preview)}</button>
      <p role="status">{previewed ? t(text.previewed) : ''}</p>
    </NxCard>;
  }

  const number = new Intl.NumberFormat(locale);
  return <div className="detail-stack">
    {id === 'command' && <div className="detail-metrics">
      <MetricTile label={t(text.sources)} value={number.format(3)} detail={t(text.monitored)} icon={<Icon name="help" size={17} />} />
      <MetricTile label={t(text.sample)} value={number.format(page.rows.length)} detail={t(text.monitored)} icon={<AdminIcon name="command" />} />
    </div>}
    {id === 'settings' && <NxCard className="language-summary">
      <strong>{t(text.current)}</strong>
      <span>{locale === 'ar' ? 'العربية' : 'English'}</span>
    </NxCard>}
    <NxCard className="records-card">
      <div className="card-heading">
        <div><h2>{t(text.sample)}</h2><p role="status">{number.format(results.length)}</p></div>
        <label className="search-field">
          <Icon name="search" size={17} />
          <span className="sr-only">{t(text.filter)}</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(text.filter)} />
        </label>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">{t(text.record)}</th><th scope="col">{t(text.context)}</th><th scope="col">{t(text.state)}</th></tr></thead>
          <tbody>{results.map((item) => <tr key={item.name.en}>
            <th scope="row"><bdi>{t(item.name)}</bdi></th>
            <td><bdi>{t(item.detail)}</bdi></td>
            <td><StatusBadge tone={item.tone}>{t(item.status)}</StatusBadge></td>
          </tr>)}</tbody>
        </table>
      </div>
      {results.length === 0 && <p className="empty">{t(text.empty)}</p>}
    </NxCard>
    {id === 'redirects' && <NxCard className="redirect-gallery">
      <h2>{t(text.icons)}</h2>
      <div>{redirectIcons.map(([path, url]) => <img
        key={path} src={url} alt="" width="32" height="32"
      />)}</div>
    </NxCard>}
    {id === 'updates' && <NxCard className="related-actions">
      <a href="#deployments"><Icon name="deploy" size={18} />{t(pages.deployments.title)}</a>
      <a href="#rollback"><Icon name="restore" size={18} />{t(pages.rollback.title)}</a>
    </NxCard>}
  </div>;
}
