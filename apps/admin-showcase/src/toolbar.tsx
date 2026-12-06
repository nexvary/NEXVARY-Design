import { useEffect, useId, useState, type ReactNode } from 'react';
import { Bell, Building2, Keyboard, Maximize, Minimize, UserRound } from 'lucide-react';
import { AppearanceSettings } from './appearance';
import { l, type Locale } from './catalog';
import type { Appearance } from '../../../packages/tokens/preferences';

const labels = {
  controls: l('Console controls', 'أدوات لوحة المالك'),
  org: l('Organization', 'المؤسسة'),
  workspace: l('Workspace', 'مساحة العمل'),
  north: l('Demo operations', 'عمليات تجريبية'),
  south: l('Demo research', 'أبحاث تجريبية'),
  owner: l('Owner workspace', 'مساحة عمل المالك'),
  writer: l('Publishing workspace', 'مساحة عمل النشر'),
  observer: l('Observation workspace', 'مساحة عمل المراقبة'),
  notifications: l('Notifications', 'الإشعارات'),
  notification: l('Sample release ready for review', 'إصدار تجريبي جاهز للمراجعة'),
  profile: l('Profile', 'الملف الشخصي'),
  profileName: l('Demo owner', 'مالك تجريبي'),
  keyboard: l('Keyboard shortcuts', 'اختصارات لوحة المفاتيح'),
  shortcut: l('Open navigation search', 'افتح البحث في التنقل'),
  fullscreen: l('Enter fullscreen', 'ادخل وضع ملء الشاشة'),
  exitFullscreen: l('Exit fullscreen', 'اخرج من وضع ملء الشاشة'),
  fullscreenError: l('Fullscreen is unavailable.', 'ملء الشاشة غير متاح.'),
  close: l('Close', 'إغلاق'),
  read: l('Mark as read', 'تعليم كمقروء'),
  readStatus: l('Read', 'مقروء'),
};

const organizations = {
  ops: { label: labels.north, workspaces: { owner: labels.owner, publishing: labels.writer } },
  research: { label: labels.south, workspaces: { observation: labels.observer } },
} as const;
type Org = keyof typeof organizations;
type Workspace = 'owner' | 'publishing' | 'observation';
export type ConsoleContext = { org: Org; workspace: Workspace };

function ControlDialog({ label, close, icon, children }: {
  label: string;
  close: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return <div className="control-entry">
    <button type="button" className="icon-button" aria-haspopup="dialog" aria-label={label} onClick={() => {
      const dialog = document.getElementById(id);
      if (dialog instanceof HTMLDialogElement) dialog.showModal();
    }}>{icon}</button>
    <dialog id={id} className="control-dialog" aria-label={label}>
      <form method="dialog" className="control-heading">
        <h2>{label}</h2>
        <button type="submit" className="icon-button">{close}</button>
      </form>
      {children}
    </dialog>
  </div>;
}

export function ToolbarControls({ locale, context, onContext, appearance, onAppearance, extraSettings }: {
  locale: Locale;
  context: ConsoleContext;
  onContext: (value: ConsoleContext) => void;
  appearance: Appearance;
  onAppearance: (value: Appearance) => void;
  extraSettings?: ReactNode;
}) {
  const [read, setRead] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  const t = (label: Record<Locale, string>) => label[locale];
  const workspaces = Object.entries(organizations[context.org].workspaces);

  useEffect(() => {
    function update() { setFullscreen(Boolean(document.fullscreenElement)); }
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  async function toggleFullscreen() {
    setFullscreenError(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenError(true);
    }
  }

  return <>
    <ControlDialog label={t(labels.controls)} close={t(labels.close)} icon={<Building2 aria-hidden="true" size={17} />}>
      <div className="control-stack">
        <label>{t(labels.org)}
          <select value={context.org} onChange={(event) => {
            const org = event.target.value as Org;
            onContext({ org, workspace: org === 'ops' ? 'owner' : 'observation' });
          }}>{Object.entries(organizations).map(([id, org]) => <option key={id} value={id}>{t(org.label)}</option>)}</select>
        </label>
        <label>{t(labels.workspace)}
          <select value={context.workspace} onChange={(event) => onContext({ ...context, workspace: event.target.value as Workspace })}>
            {workspaces.map(([id, label]) => <option key={id} value={id}>{t(label)}</option>)}
          </select>
        </label>
        <AppearanceSettings locale={locale} value={appearance} onChange={onAppearance} />
        {extraSettings}
        <details>
          <summary><Keyboard aria-hidden="true" size={16} /> {t(labels.keyboard)}</summary>
          <div>{t(labels.shortcut)} <kbd dir="ltr">Ctrl/⌘ + K</kbd></div>
        </details>
        <button type="button" className="icon-button" onClick={() => void toggleFullscreen()}>
          {fullscreen ? <Minimize aria-hidden="true" size={17} /> : <Maximize aria-hidden="true" size={17} />}
          {t(fullscreen ? labels.exitFullscreen : labels.fullscreen)}
        </button>
        {fullscreenError && <p role="status">{t(labels.fullscreenError)}</p>}
      </div>
    </ControlDialog>
    <ControlDialog label={t(labels.notifications)} close={t(labels.close)} icon={<Bell aria-hidden="true" size={17} />}>
      <div className="control-stack">
        <p>{t(labels.notification)}</p>
        <button type="button" className="icon-button" onClick={() => setRead(true)} disabled={read}>{t(read ? labels.readStatus : labels.read)}</button>
      </div>
    </ControlDialog>
    <ControlDialog label={t(labels.profile)} close={t(labels.close)} icon={<UserRound aria-hidden="true" size={17} />}>
      <div className="control-stack">
        <p>{t(labels.profileName)}</p>
        <p><bdi>owner@example.invalid</bdi></p>
      </div>
    </ControlDialog>
  </>;
}
