import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { AdminCommand, type CommandLabels } from './command';
import { AdminNav, allowedNavigation, type AdminGroup } from './navigation';

export type { AdminGroup, AdminLink } from './navigation';

export type NavigationAdapter = {
  active: string;
  navigate: (id: string) => void;
};

export type AdminBreadcrumb = { label: string; href?: string; destination?: string };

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
  contextActions?: ReactNode;
  organization?: ReactNode;
  breadcrumbs?: { label: string; items: readonly AdminBreadcrumb[] };
  clock?: ReactNode;
  backgroundImages?: { day?: string; night?: string };
  footer?: ReactNode;
  children: ReactNode;
};

const noPermissions = new Set<string>();

export function AdminShell(props: ShellProps) {
  const drawer = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const drawerDismiss = useRef<HTMLButtonElement>(null);
  const { actions, backgroundImages, brand, breadcrumbs, children, clock, closeLabel, collapsible, command, contextActions,
    footer, groups, navigation, organization,
    navigationLabel, permissions = noPermissions, skipLabel, title } = props;
  const allowed = allowedNavigation(groups, permissions);
  const collapsed = collapsible?.collapsed ?? false;
  const SidebarIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  function navigate(id: string) {
    drawer.current?.close();
    navigation.navigate(id);
    main.current?.focus();
  }

  function trapDrawerFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')]
      .filter((node) => node.getClientRects().length > 0);
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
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
    <dialog ref={drawer} className="nav-drawer" aria-label={navigationLabel} onKeyDown={trapDrawerFocus}>
      <div className="drawer-heading">
        {brand}
        <button ref={drawerDismiss} type="button" className="icon-button" aria-label={closeLabel} onClick={() => drawer.current?.close()}>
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
            aria-haspopup="dialog" onClick={() => {
              drawer.current?.showModal();
              drawerDismiss.current?.focus();
            }}>
            <Menu aria-hidden="true" size={18} />
          </button>
          {collapsible && <button type="button" className="icon-button desktop-toggle" aria-label={collapsible.label}
            aria-pressed={collapsed} onClick={collapsible.toggle}><SidebarIcon aria-hidden="true" size={18} /></button>}
          <span>{title}</span>
          {organization && <span className="admin-organization">{organization}</span>}
        </div>
        {clock && <div className="topbar-clock">{clock}</div>}
        <div className="topbar-actions">
          {command && <AdminCommand groups={allowed} labels={command} onNavigate={navigate} />}
          {actions}
        </div>
      </header>
      <main ref={main} id="main-content" tabIndex={-1} className="main-content">
        {(breadcrumbs || contextActions) && <div className="admin-page-context">
          {breadcrumbs && <nav aria-label={breadcrumbs.label}><ol className="admin-breadcrumbs">
            {breadcrumbs.items.map((item, index) => {
              const current = index === breadcrumbs.items.length - 1;
              return <li key={index}>
                {index > 0 && <ChevronRight aria-hidden="true" size={14} className="admin-breadcrumb-arrow" />}
                {current ? <span aria-current="page"><bdi>{item.label}</bdi></span> : item.href ?
                  <a href={item.href} onClick={(event) => {
                    if (item.destination && event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
                      event.preventDefault();
                      navigate(item.destination);
                    }
                  }}><bdi>{item.label}</bdi></a> : <bdi>{item.label}</bdi>}
              </li>;
            })}
          </ol></nav>}
          {contextActions && <div className="admin-context-actions">{contextActions}</div>}
        </div>}
        {children}
      </main>
    </div>
  </div>;
}
