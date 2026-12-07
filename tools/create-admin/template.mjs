const widgets = {
  authentication: {
    imports:
      "import { AuthFlowCard, createSameOriginAuthAdapter } from '@nexvary/auth-ui';",
    view: "<AuthFlowCard flow='login' locale={locale} adapter={authAdapter} />",
  },
  charts: {
    imports: "import { ChartCard } from '@nexvary/charts'; import '@nexvary/charts/styles.css';",
    view: "<ChartCard title={words.charts} kind='line' locale={locale} dataset={{state:'ready', origin:'simulated', points:[{id:'one',label:'1',value:10},{id:'two',label:'2',value:28}]}} />",
  },
  clock: {
    imports: "import { NxDigitalClock, defaultClock } from '@nexvary/admin';",
    view: "<NxDigitalClock locale={locale} options={{ ...defaultClock, ...settings.clock }} />",
  },
  updates: {
    imports:
      "import { UpdateCenter } from './update-center'; import { createUpdateCheckSource } from './update-client';",
    view: "<UpdateCenter locale={locale} initial={{installed:designVersion, channel:settings.channel, maintenance:false, stages:{}, history:[]}} source={updateSource} />",
  },
  diagnostics: {
    imports: "import { SecurityDiagnostics } from './diagnostics';",
    view: "<SecurityDiagnostics locale={locale} />",
  },
};

export function mainSource(backend, selected, logo) {
  const inertia = backend === "laravel-inertia";
  const rest = backend === "react-rest";
  const sections = selected
    .map((name) => `{id: '${name}', label: words.${name}, href: '#${name}'}`)
    .join(", ");
  const content = selected
    .map((name) => `{active === '${name}' && ${widgets[name].view}}`)
    .join("\n");
  return `
import { useState${rest ? ", useEffect" : ""} } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminShell } from '@nexvary/admin';
import { Icon, type IconName } from '@nexvary/icons';
import { DeveloperAbout } from './developer-about';
import { nexvaryCompany, developerLabel } from './company';
import { settings } from './settings';
import '@nexvary/tokens/theme.css';
import '@nexvary/admin/styles.css';
import '@nexvary/ui/styles.css';
import './installer.css';
${inertia ? "import { createInertiaApp } from '@inertiajs/react'; import { createInertiaNavigation } from '@nexvary/inertia';" : ""}
${selected.map((name) => widgets[name].imports).join("\n")}

const { locale, productName, theme, designVersion } = settings;
const configuredTheme: string = theme;
const copy = {
  en: { home: 'Workspace', reports: 'Reports', close: 'Close', skip: 'Skip to content', authentication: 'Authentication', charts: 'Analytics', clock: 'Digital clock', diagnostics: 'Security diagnostics', updates: 'Update center', loading: 'Loading status', unavailable: 'Status unavailable', sample: 'Simulated data', rights: 'All rights reserved' },
  ar: { home: 'مساحة العمل', reports: 'التقارير', close: 'إغلاق', skip: 'انتقل إلى المحتوى', authentication: 'المصادقة', charts: 'التحليلات', clock: 'الساعة الرقمية', diagnostics: 'التشخيص الأمني', updates: 'مركز التحديثات', loading: 'جارٍ تحميل الحالة', unavailable: 'الحالة غير متاحة', sample: 'بيانات محاكية', rights: 'جميع الحقوق محفوظة' },
};
const words = copy[locale];
document.documentElement.lang = locale;
document.documentElement.dir = { ar: 'rtl', en: 'ltr' }[locale];
function applyTheme() {
  document.documentElement.dataset.theme = configuredTheme === 'system' ? (scheme.matches ? 'dark' : 'light') : theme;
}
const scheme = matchMedia('(prefers-color-scheme: dark)');
applyTheme();
if (configuredTheme === 'system') scheme.addEventListener('change', applyTheme);
${
  selected.includes("authentication")
    ? `const authPath: string | null = settings.authPath;
const csrf = () => document.querySelector('meta[name="nx-csrf-token"]')?.getAttribute('content') ?? '';
const authAdapter = authPath && csrf() ? createSameOriginAuthAdapter({ path: authPath, csrf }) : undefined;`
    : ""
}
${
  selected.includes("updates")
    ? `const updatePath: string | null = settings.updatePath;
const updateSource = updatePath ? createUpdateCheckSource(updatePath) : undefined;`
    : ""
}
document.title = productName;
const seal = new URL('./nexvary-corporate-seal.webp', import.meta.url).href;
${logo ? `const productLogo = new URL('./${logo}', import.meta.url).href;` : ""}

${
  rest
    ? `
function RestStatus() {
  const [status, setStatus] = useState<string>(words.loading);
  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + 'sample-status.json', { credentials: 'same-origin', signal: controller.signal }).then(async response => {
      const data: unknown = await response.json();
      if (!response.ok || !data || typeof data !== 'object' || !('count' in data) ||
        typeof data.count !== 'number' || !Number.isFinite(data.count)) throw new Error('Unavailable');
      setStatus(new Intl.NumberFormat(locale).format(data.count));
    }).catch(() => { if (!controller.signal.aborted) setStatus(words.unavailable); });
    return () => controller.abort();
  }, []);
  return <p role="status">{words.sample} · {status}</p>;
}`
    : ""
}

function Console(${inertia ? "{ section }: { section?: string }" : ""}) {
  const [tab, setTab] = useState<string>();
  const active = tab ?? ${inertia ? "section ?? 'workspace'" : "'workspace'"};
  ${inertia ? "const pages = createInertiaNavigation(active, {workspace:'/',reports:'/reports'});" : ""}
  const links = [
    {id:'workspace', label:words.home, href:${inertia ? "'/'" : "'#workspace'"}},
    ${inertia ? "{id:'reports', label:words.reports, href:'/reports'}," : ""}
    {id:'about', label:developerLabel[locale], href:'#about'},
    ${sections}
  ];
  const icons: Readonly<Record<string, IconName>> = { workspace: 'dashboard', reports: 'analytics', about: 'info',
    authentication: 'key', charts: 'analytics', clock: 'clock', diagnostics: 'shield', updates: 'package' };
  const label = links.find((link) => link.id === active)?.label ?? words.home;
  return <AdminShell brand={<strong className="generated-brand">${logo ? '<img src={productLogo} alt="" /> ' : ""}{productName}</strong>}
    groups={[{label:words.home,links:links.map((link) => ({...link,icon:<Icon name={icons[link.id] ?? 'settings'} />}))}]} title={label}
    navigation={{active,navigate(id) {
      ${inertia ? "if (id === 'workspace' || id === 'reports') { setTab(undefined); pages.navigate(id); return; }" : ""}
      setTab(id);
    }}}
    navigationLabel={words.home} closeLabel={words.close} skipLabel={words.skip}>
    <h1>{label}</h1>
    {active === 'about' && <DeveloperAbout locale={locale} product={{name:productName, version:'0.0.0',
      designVersion, licenseText:words.rights, approvedLogo:{src:seal, alt:nexvaryCompany.seal.alt[locale]}}} />}
    ${rest ? "{active === 'workspace' && <RestStatus />}" : ""}
    ${content}
  </AdminShell>;
}
${
  inertia
    ? `void createInertiaApp({resolve: () => Console, setup({el,App,props}) {
  if (el) createRoot(el).render(<App {...props} />);
}});`
    : "createRoot(document.getElementById('root')!).render(<Console />);"
}
`;
}
