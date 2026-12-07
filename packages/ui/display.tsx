import { Icon } from '@nexvary/icons';
import { useId, useState, type ReactNode } from 'react';
import { Avatar as RadixAvatar } from 'radix-ui';
import { Button } from './fields';
import { NxCard, StatusBadge, type Tone } from './primitives';

export { NxCard as Card, StatusBadge as Badge };

export function Alert({ title, children, urgent }: { title: string; children?: ReactNode; urgent?: boolean }) {
  return <div className="nx-notice" role={urgent ? 'alert' : 'status'}><strong>{title}</strong>{children}</div>;
}

export function Progress({ label, value, maximum = 100 }: { label: string; value?: number; maximum?: number }) {
  return <progress className="nx-progress" aria-label={label} value={value} max={maximum} />;
}

export function Skeleton() {
  return <div className="nx-skeleton" aria-hidden="true" />;
}

export function Avatar({ name, initials, image }: { name: string; initials: string; image?: string }) {
  return <RadixAvatar.Root className="nx-avatar" role="img" aria-label={name}>
    {image && <RadixAvatar.Image src={image} alt="" />}
    <RadixAvatar.Fallback aria-hidden="true">{initials}</RadixAvatar.Fallback>
  </RadixAvatar.Root>;
}

export function Stepper({ steps, active, completeLabel }: {
  steps: readonly { id: string; label: string }[]; active: string; completeLabel?: string;
}) {
  const activeIndex = steps.findIndex((step) => step.id === active);
  return <ol className="nx-stepper">{steps.map((step, index) => <li key={step.id}
    aria-current={index === activeIndex ? 'step' : undefined} data-complete={index < activeIndex || undefined}>
    {step.label}{completeLabel && index < activeIndex && <span className="nx-visually-hidden">, {completeLabel}</span>}
  </li>)}</ol>;
}

export function Timeline({ events }: { events: readonly { id: string; title: string; dateTime: string; dateLabel: string; tone?: Tone }[] }) {
  const order = (dateTime: string) => {
    const timestamp = Date.parse(dateTime);
    return Number.isFinite(timestamp) ? timestamp : Infinity;
  };
  const chronological = [...events].sort((a, b) => order(a.dateTime) - order(b.dateTime));
  return <ol className="nx-timeline">{chronological.map((event) => <li key={event.id}>
    <StatusBadge tone={event.tone}><time dateTime={event.dateTime}>{event.dateLabel}</time></StatusBadge>
    <span>{event.title}</span>
  </li>)}</ol>;
}

export type TreeNode = { id: string; label: string; children?: readonly TreeNode[] };

export function TreeView({ label, nodes, onSelect }: {
  label: string; nodes: readonly TreeNode[]; onSelect?: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(() => new Set<string>());
  const [selection, setSelection] = useState<string>();
  const instance = useId();

  function flatten(items: readonly TreeNode[], parentId?: string, level = 1): Array<{
    item: TreeNode; parentId?: string; level: number;
  }> {
    return items.flatMap((item) => [
      { item, parentId, level },
      ...(expanded.has(item.id) ? flatten(item.children ?? [], item.id, level + 1) : []),
    ]);
  }

  const visible = flatten(nodes);
  const [focused, setFocused] = useState<string>();
  const active = visible.some(({ item }) => item.id === focused) ? focused : visible[0]?.item.id;

  function move(id: string | undefined) {
    if (!id) return;
    setFocused(id);
    document.getElementById(`${instance}-${id}`)?.focus();
  }

  function toggle(id: string) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  }

  return <ul role="tree" aria-label={label} className="nx-tree">
    {visible.map(({ item, parentId, level }, index) => {
      const canExpand = Boolean(item.children?.length);
      function select() {
        if (canExpand) toggle(item.id);
        else {
          setSelection(item.id);
          onSelect?.(item.id);
        }
      }

      return <li role="treeitem" key={item.id} id={`${instance}-${item.id}`}
        tabIndex={active === item.id ? 0 : -1} aria-level={level}
        aria-expanded={canExpand ? expanded.has(item.id) : undefined}
        aria-selected={!canExpand ? selection === item.id : undefined}
        style={{ paddingInlineStart: `${(level - 1) * 16 + 8}px` }}
        onFocus={() => setFocused(item.id)} onClick={() => { move(item.id); select(); }}
        onKeyDown={(event) => {
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const expandKey = rtl ? 'ArrowLeft' : 'ArrowRight';
          const closeKey = rtl ? 'ArrowRight' : 'ArrowLeft';
          switch (event.key) {
            case 'ArrowDown': move(visible[index + 1]?.item.id); break;
            case 'ArrowUp': move(visible[index - 1]?.item.id); break;
            case 'Home': move(visible[0]?.item.id); break;
            case 'End': move(visible.at(-1)?.item.id); break;
            case expandKey:
              if (canExpand && !expanded.has(item.id)) toggle(item.id);
              else if (canExpand) move(item.children?.[0]?.id);
              break;
            case closeKey:
              if (canExpand && expanded.has(item.id)) toggle(item.id);
              else move(parentId);
              break;
            case 'Enter':
            case ' ': select(); break;
            default: return;
          }
          event.preventDefault();
        }}>{item.label}</li>;
    })}
  </ul>;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <NxCard className="nx-notice"><strong>{title}</strong>{children}{action}</NxCard>;
}

export function LoadingState({ label }: { label: string }) {
  return <div role="status" className="nx-notice">{label}<Skeleton /></div>;
}

export function ErrorState({ message, action }: { message: string; action?: ReactNode }) {
  return <Alert title={message} urgent>{action}</Alert>;
}

export function CopyButton({ value, copy, success, failure, disabled }: {
  value: string; copy: string; success: string; failure: string; disabled?: boolean;
}) {
  const [status, setStatus] = useState('');
  async function write() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(success);
    } catch {
      setStatus(failure);
    }
  }
  return <div className="nx-action-row">
    <Button disabled={disabled} onClick={() => void write()}><Icon name="copy" size={16} /> {copy}</Button>
    <span role="status">{status}</span>
  </div>;
}

export function CodeViewer({ code, label }: { code: string; label: string }) {
  return <pre className="nx-code" dir="ltr" tabIndex={0} aria-label={label}><code>{code}</code></pre>;
}

export function JSONViewer({ value, label, invalid }: { value: unknown; label: string; invalid: string }) {
  try {
    const text = JSON.stringify(value, null, 2);
    if (text === undefined) return <ErrorState message={invalid} />;
    return <CodeViewer code={text} label={label} />;
  } catch {
    return <ErrorState message={invalid} />;
  }
}
