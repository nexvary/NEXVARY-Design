import { useRef, type CSSProperties, type ReactNode } from 'react';
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { AdminCommand, type CommandLabels } from './command';
import { AdminNav, allowedNavigation, type AdminGroup } from './navigation';

export type { AdminGroup, AdminLink } from './navigation';

export type NavigationAdapter = {
  active: string;
  navigate: (id: string) => void;
};

type ShellProps = {
  brand: ReactNode;
  groups: readonly AdminGroup[];
  navigation: NavigationAdapter;
  permissions?: ReadonlySet<string>;
  title: string;
  navigationLabel: string;
  closeLabel: string;
  skipLabel: string;
  collapsible?: { collapsed: boolean; label: string; toggle: () => void };
  command?: CommandLabels;
  actions?: ReactNode;
  clock?: ReactNode;
  backgroundImages?: { day?: string; night?: string };
  footer?: ReactNode;
  children: ReactNode;
};

const noPermissions = new Set<string>();

export function AdminShell(props: ShellProps) {
  const drawer = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const { actions, backgroundImages, brand, children, clock, closeLabel, collapsible, command, footer, groups, navigation,
    navigationLabel, permissions = noPermissions, skipLabel, title } = props;
  const allowed = allowedNavigation(groups, permissions);
  const collapsed = collapsible?.collapsed ?? false;
  const SidebarIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  function navigate(id: string) {
    drawer.current?.close();
    navigation.navigate(id);
    main.current?.focus();
  }

  const nav = (collapsed = false) => <AdminNav
    active={navigation.active}
    groups={allowed}
    label={navigationLabel}
    collapsed={collapsed}
    onNavigate={navigate}
  />;

  function backgroundUrl(path?: string) {
    if (!path || !/^(?:\.\/|\/(?!\/))[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(?:webp|avif)$/i.test(path)) return undefined;
    return `url(${JSON.stringify(path)})`;
  }

  const background = {
    '--nx-day-image': backgroundUrl(backgroundImages?.day),
    '--nx-night-image': backgroundUrl(backgroundImages?.night),
  } as CSSProperties;

  return <div className="admin-shell" data-collapsed={collapsed} style={background}>
    <a className="skip-link" href="#main-content" onClick={(event) => {
      event.preventDefault();
      main.current?.focus();
    }}>{skipLabel}</a>
    <aside className="sidebar">
      {brand}
      {nav(collapsed)}
      {footer}
    </aside>
    <dialog ref={drawer} className="nav-drawer" aria-label={navigationLabel}>
      <div className="drawer-heading">
        {brand}
        <button type="button" className="icon-button" aria-label={closeLabel} onClick={() => drawer.current?.close()}>
          <X aria-hidden="true" size={18} />
        </button>
      </div>
      {nav()}
      {footer}
    </dialog>
    <div className="admin-workspace">
      <header className="topbar" data-clock={Boolean(clock)}>
        <div className="topbar-title">
          <button type="button" className="icon-button mobile-toggle" aria-label={navigationLabel}
            aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
            <Menu aria-hidden="true" size={18} />
          </button>
          {collapsible && <button type="button" className="icon-button desktop-toggle" aria-label={collapsible.label}
            aria-pressed={collapsed} onClick={collapsible.toggle}><SidebarIcon aria-hidden="true" size={18} /></button>}
          <span>{title}</span>
        </div>
        {clock && <div className="topbar-clock">{clock}</div>}
        <div className="topbar-actions">
          {command && <AdminCommand groups={allowed} labels={command} onNavigate={navigate} />}
          {actions}
        </div>
      </header>
      <main ref={main} id="main-content" tabIndex={-1} className="main-content">{children}</main>
    </div>
  </div>;
}
