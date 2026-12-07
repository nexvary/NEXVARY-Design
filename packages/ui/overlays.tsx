import { useRef, useState, type ReactNode } from 'react';
import { Accordion as RadixAccordion, AlertDialog, Dialog as RadixDialog, DropdownMenu, Popover as RadixPopover,
  Tabs as RadixTabs, Toast as RadixToast, Tooltip as RadixTooltip } from 'radix-ui';
import { Button } from './fields';

type DialogProps = {
  trigger: string; title: string; description: string; close: string; children: ReactNode; disabled?: boolean; closeDisabled?: boolean;
};

function Modal({ trigger, title, description, close, children, disabled, closeDisabled, placement }: DialogProps &
  { placement: 'center' | 'start' | 'end' }) {
  return <RadixDialog.Root>
    <RadixDialog.Trigger asChild><Button disabled={disabled}>{trigger}</Button></RadixDialog.Trigger>
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="nx-overlay" />
      <RadixDialog.Content className="nx-overlay-content" data-placement={placement}
        onEscapeKeyDown={(event) => { if (closeDisabled) event.preventDefault(); }}
        onInteractOutside={(event) => { if (closeDisabled) event.preventDefault(); }}>
        <RadixDialog.Title>{title}</RadixDialog.Title>
        <RadixDialog.Description>{description}</RadixDialog.Description>
        {children}
        <RadixDialog.Close asChild><Button disabled={closeDisabled}>{close}</Button></RadixDialog.Close>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  </RadixDialog.Root>;
}

export function Dialog(props: DialogProps) {
  return <Modal {...props} placement="center" />;
}

export function Drawer(props: DialogProps) {
  return <Modal {...props} placement="start" />;
}

export function Sheet(props: DialogProps) {
  return <Modal {...props} placement="end" />;
}

export function ConfirmAction({ trigger, title, description, cancel, confirm, onConfirm, onError, disabled }: {
  trigger: string; title: string; description: string; cancel: string; confirm: string;
  onConfirm: () => void | Promise<void>; onError?: () => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  async function accept() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      onError?.();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <AlertDialog.Root open={open} onOpenChange={(next) => { if (!inFlight.current) setOpen(next); }}>
    <AlertDialog.Trigger asChild><Button disabled={disabled}>{trigger}</Button></AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="nx-overlay" />
      <AlertDialog.Content className="nx-overlay-content" data-placement="center">
        <AlertDialog.Title>{title}</AlertDialog.Title>
        <AlertDialog.Description>{description}</AlertDialog.Description>
        <div className="nx-action-row">
          <AlertDialog.Cancel asChild><Button disabled={busy}>{cancel}</Button></AlertDialog.Cancel>
          <AlertDialog.Action asChild><Button variant="danger" loading={busy} onClick={(event) => {
            event.preventDefault();
            void accept();
          }}>{confirm}</Button></AlertDialog.Action>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>;
}

export function Tooltip({ content, children }: { content: string; children: ReactNode }) {
  return <RadixTooltip.Provider>
    <RadixTooltip.Root><RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal><RadixTooltip.Content className="nx-floating">{content}</RadixTooltip.Content></RadixTooltip.Portal>
    </RadixTooltip.Root>
  </RadixTooltip.Provider>;
}

export function Popover({ trigger, label, children }: { trigger: string; label: string; children: ReactNode }) {
  return <RadixPopover.Root><RadixPopover.Trigger asChild><Button>{trigger}</Button></RadixPopover.Trigger>
    <RadixPopover.Portal><RadixPopover.Content className="nx-floating" aria-label={label} sideOffset={6}>{children}</RadixPopover.Content></RadixPopover.Portal>
  </RadixPopover.Root>;
}

export function Dropdown({ trigger, items, dir }: {
  trigger: string; dir: 'ltr' | 'rtl';
  items: readonly { id: string; label: string; disabled?: boolean; onSelect: () => void }[];
}) {
  return <DropdownMenu.Root dir={dir}><DropdownMenu.Trigger asChild><Button>{trigger}</Button></DropdownMenu.Trigger>
    <DropdownMenu.Portal><DropdownMenu.Content className="nx-floating nx-dropdown" sideOffset={6}>
      {items.map((item) => <DropdownMenu.Item key={item.id} disabled={item.disabled} onSelect={item.onSelect}>
        {item.label}
      </DropdownMenu.Item>)}
    </DropdownMenu.Content></DropdownMenu.Portal>
  </DropdownMenu.Root>;
}

type Section = { id: string; label: string; content: ReactNode; disabled?: boolean };

export function Tabs({ label, sections, dir }: { label: string; sections: readonly Section[]; dir: 'ltr' | 'rtl' }) {
  const first = sections.find((section) => !section.disabled);
  return <RadixTabs.Root defaultValue={first?.id} dir={dir}>
    <RadixTabs.List className="nx-action-row nx-tab-list" aria-label={label}>{sections.map((section) =>
      <RadixTabs.Trigger className="nx-control-button" key={section.id} disabled={section.disabled} value={section.id}>{section.label}</RadixTabs.Trigger>)}</RadixTabs.List>
    {sections.map((section) => <RadixTabs.Content className="nx-tab-panel" key={section.id} value={section.id}>{section.content}</RadixTabs.Content>)}
  </RadixTabs.Root>;
}

type AccordionSelection =
  | { mode?: 'multiple'; value?: string[]; onChange?: (value: string[]) => void }
  | { mode: 'single'; value?: string; onChange?: (value: string) => void };

export function Accordion({ sections, dir, ...selection }: { sections: readonly Section[]; dir: 'ltr' | 'rtl' } & AccordionSelection) {
  const items = sections.map((section) => <RadixAccordion.Item className="nx-accordion-row" key={section.id} value={section.id} disabled={section.disabled}>
    <RadixAccordion.Header><RadixAccordion.Trigger className="nx-control-button">{section.label}</RadixAccordion.Trigger></RadixAccordion.Header>
    <RadixAccordion.Content className="nx-tab-panel">{section.content}</RadixAccordion.Content>
  </RadixAccordion.Item>);
  if (selection.mode === 'single') {
    return <RadixAccordion.Root type="single" dir={dir} collapsible value={selection.value} onValueChange={selection.onChange}>{items}</RadixAccordion.Root>;
  }
  return <RadixAccordion.Root type="multiple" dir={dir} value={selection.value} onValueChange={selection.onChange}>{items}</RadixAccordion.Root>;
}

export function Toast({ open, onOpenChange, title, description, close, label, urgent }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; close: string; label: string; urgent?: boolean;
}) {
  return <RadixToast.Provider label={label}>
    <RadixToast.Root type={urgent ? "foreground" : "background"} open={open} onOpenChange={onOpenChange} className="nx-toast">
      <RadixToast.Title>{title}</RadixToast.Title>
      {description && <RadixToast.Description>{description}</RadixToast.Description>}
      <RadixToast.Close asChild><Button>{close}</Button></RadixToast.Close>
    </RadixToast.Root>
    <RadixToast.Viewport className="nx-toast-viewport" />
  </RadixToast.Provider>;
}
