import { useRef, type MouseEvent, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';

export type AdminLink = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
};

export type AdminGroup = { label: string; links: readonly AdminLink[] };

type ShellProps = {
  brand: ReactNode;
  groups: readonly AdminGroup[];
  active: string;
  title: string;
  navigationLabel: string;
  closeLabel: string;
  skipLabel: string;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  onNavigate?: (id: string) => void;
};

export function AdminNav({ groups, active, label, onNavigate }: {
  groups: readonly AdminGroup[];
  active: string;
  label: string;
  onNavigate?: (id: string) => void;
}) {
  function follow(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (!onNavigate || event.button !== 0 || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    onNavigate(id);
  }

  return <nav aria-label={label} className="admin-nav">
    {groups.map((group) => <div key={group.label} className="nav-group">
      <p className="nav-group-label">{group.label}</p>
      {group.links.map((link) => <a
        className="nav-item"
        key={link.id}
        href={link.href}
        aria-current={active === link.id ? 'page' : undefined}
        onClick={(event) => follow(event, link.id)}
      >
        {link.icon}
        <span>{link.label}</span>
      </a>)}
    </div>)}
  </nav>;
}

export function AdminShell(props: ShellProps) {
  const drawer = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const { active, actions, brand, children, closeLabel, footer, groups, navigationLabel, onNavigate, skipLabel, title } = props;

  function navigate(id: string) {
    drawer.current?.close();
    onNavigate?.(id);
    main.current?.focus();
  }

  const nav = () => <AdminNav
    active={active}
    groups={groups}
    label={navigationLabel}
    onNavigate={onNavigate ? navigate : undefined}
  />;

  return <div className="admin-shell">
    <a className="skip-link" href="#main-content" onClick={(event) => {
      event.preventDefault();
      main.current?.focus();
    }}>{skipLabel}</a>
    <aside className="sidebar">
      {brand}
      {nav()}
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
      <header className="topbar">
        <div className="topbar-title">
          <button type="button" className="icon-button mobile-toggle" aria-label={navigationLabel}
            aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
            <Menu aria-hidden="true" size={18} />
          </button>
          <span>{title}</span>
        </div>
        <div className="topbar-actions">{actions}</div>
      </header>
      <main ref={main} id="main-content" tabIndex={-1} className="main-content">{children}</main>
    </div>
  </div>;
}
