import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Search, X } from 'lucide-react';
import { flattenNavigation, type AdminGroup } from './navigation';

export type CommandLabels = {
  open: string;
  query: string;
  empty: string;
  close: string;
};

function searchable(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/[\p{M}\u0640]/gu, '').trim();
}

export function AdminCommand({ groups, labels, onNavigate }: {
  groups: readonly AdminGroup[];
  labels: CommandLabels;
  onNavigate: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const links = flattenNavigation(groups.flatMap((group) => group.links));
  const visible = links.filter((link) => searchable(link.label).includes(searchable(query)));

  function open() {
    dialog.current?.showModal();
    search.current?.focus();
  }

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && (event.code === 'KeyK' || event.key.toLowerCase() === 'k')) {
        if (document.querySelector('dialog[open]') || dialog.current?.open) return;
        event.preventDefault();
        open();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  function keyboard(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismiss();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = Array.from(dialog.current?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []);
    const first = items[0];
    if (!first) return;
    event.preventDefault();
    const index = items.findIndex((link) => link === document.activeElement);
    if (index === -1) {
      first.focus();
    } else if (index === 0 && event.key === 'ArrowUp') {
      search.current?.focus();
    } else {
      items[Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))]?.focus();
    }
  }

  function dismiss() {
    dialog.current?.close();
    setQuery('');
    trigger.current?.focus();
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.button !== 0 || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    dialog.current?.close();
    setQuery('');
    onNavigate(id);
  }

  return <>
    <button ref={trigger} type="button" className="command-trigger icon-button" aria-label={labels.open}
      aria-haspopup="dialog" onClick={open}><Search size={17} aria-hidden="true" /><span>{labels.open}</span></button>
    <dialog ref={dialog} className="command-dialog" aria-label={labels.open} onKeyDown={keyboard} onCancel={(event) => {
      event.preventDefault();
      dismiss();
    }}>
      <div className="command-heading">
        <label className="search-field">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">{labels.query}</span>
          <input ref={search} type="search" value={query} placeholder={labels.query}
            onChange={(event) => setQuery(event.target.value)} />
        </label>
        <button type="button" className="icon-button" aria-label={labels.close} onClick={dismiss}>
          <X aria-hidden="true" size={18} />
        </button>
      </div>
      {visible.length ? <ul className="nav-items command-results">{visible.map((link) => <li key={link.id}>
        <a className="nav-item" href={link.href} onClick={(event) => follow(event, link.id)}>{link.icon}{link.label}</a>
      </li>)}</ul> : <p className="empty" role="status">{labels.empty}</p>}
    </dialog>
  </>;
}
