import { useEffect, useId, useState, type MouseEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export type AdminLink = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  requires?: string;
  badge?: { value: string; label: string };
  children?: readonly AdminLink[];
};

export type AdminGroup = { label: string; links: readonly AdminLink[] };

export function allowedNavigation(groups: readonly AdminGroup[], permissions: ReadonlySet<string>): AdminGroup[] {
  function filter(links: readonly AdminLink[]): AdminLink[] {
    return links.flatMap((link) => {
      if (link.requires && !permissions.has(link.requires)) return [];
      return [{ ...link, children: link.children ? filter(link.children) : undefined }];
    });
  }

  return groups.map(({ label, links }) => ({ label, links: filter(links) }))
    .filter(({ links }) => links.length > 0);
}

export function flattenNavigation(links: readonly AdminLink[]): AdminLink[] {
  return links.flatMap((link) => [link, ...flattenNavigation(link.children ?? [])]);
}

function NavRow({ link, active, collapsed, onNavigate }: {
  link: AdminLink;
  active: string;
  collapsed: boolean;
  onNavigate?: (id: string) => void;
}) {
  const panelId = useId();
  const children = link.children ?? [];
  const [expanded, setExpanded] = useState(true);
  const shown = children.length > 0 && expanded;
  const currentChild = flattenNavigation(children).some(({ id }) => id === active);

  useEffect(() => {
    if (currentChild) setExpanded(true);
  }, [active, currentChild]);

  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (!onNavigate || event.button !== 0 || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    onNavigate(link.id);
  }

  return <li>
    <div className="nav-row">
      <a className="nav-item" href={link.href} aria-current={active === link.id ? 'page' : undefined}
        onClick={follow} aria-label={link.label} aria-description={link.badge?.label} title={collapsed ? link.label : undefined}>
        {link.icon}
        <span className={collapsed ? 'sr-only' : undefined}>{link.label}</span>
      </a>
      {link.badge && !collapsed && <span className="nav-count" aria-hidden="true">{link.badge.value}</span>}
      {children.length > 0 && !collapsed && <button type="button" className="nav-disclosure" aria-label={link.label}
        aria-expanded={shown} aria-controls={panelId} onClick={() => setExpanded(!shown)}>
        <ChevronDown size={15} aria-hidden="true" />
      </button>}
    </div>
    {children.length > 0 && !collapsed && <ul id={panelId} className="nav-children" hidden={!shown}>
      {children.map((child) => <NavRow key={child.id} link={child} active={active} collapsed={collapsed} onNavigate={onNavigate} />)}
    </ul>}
  </li>;
}

export function AdminNav({ groups, active, label, collapsed = false, onNavigate }: {
  groups: readonly AdminGroup[];
  active: string;
  label: string;
  collapsed?: boolean;
  onNavigate?: (id: string) => void;
}) {
  return <nav aria-label={label} className="admin-nav">
    {groups.map((group) => <div key={group.label} className="nav-group">
      <p className={collapsed ? 'sr-only' : 'nav-group-label'}>{group.label}</p>
      <ul className="nav-items">
        {(collapsed ? flattenNavigation(group.links) : group.links).map((link) => <NavRow key={link.id} link={link} active={active}
          collapsed={collapsed} onNavigate={onNavigate} />)}
      </ul>
    </div>)}
  </nav>;
}
