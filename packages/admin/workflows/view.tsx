import { Icon } from '@nexvary/icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Checkbox, ConfirmAction, Input, Select, Textarea } from '@nexvary/ui';
import {
  WorkflowFailure, contentLocales, rolePermissions, type AdministrativeWorkflows, type Content, type ContentLocale,
  type Role, type Settings, type TemplateScope, type WorkflowData, type WorkflowMutation, type WorkflowName, type WorkflowProblem,
} from './workflow-contract';
import { copy } from './words';

type Text = typeof copy[ContentLocale];
type Submit = (request: WorkflowMutation) => Promise<void>;

function choose(options: readonly string[], text: Readonly<Record<string, string>>) {
  return options.map((value) => ({ value, label: text[value] ?? value }));
}

function Controls({ text, changed, reset }: { text: Text; changed: boolean; reset: () => void }) {
  return <div className="nx-action-row">
    <Button type="submit" disabled={!changed}>{text.save}</Button>
    <Button onClick={reset} disabled={!changed}>{text.cancel}</Button>
    {changed && <span>{text.unsaved}</span>}
  </div>;
}

function SettingsForm({ data, text, submit }: { data: Settings; text: Text; submit: Submit }) {
  const [draft, setDraft] = useState(data);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setDraft((previous) => ({ ...previous, [key]: value }));
  return <form onSubmit={(event) => { event.preventDefault(); void submit({ action: 'save-settings', value: draft }); }}>
    <fieldset><legend>{text.general}</legend><Input label={text.name} value={draft.name} onChange={(e) => set('name', e.target.value)} /></fieldset>
    <fieldset><legend>{text.locale}</legend><Select label={text.locale} options={choose(contentLocales, text)}
      value={draft.locale} onChange={(e) => set('locale', e.target.value as ContentLocale)} /></fieldset>
    <fieldset><legend>{text.appearance}</legend><Select label={text.theme} options={choose(['system', 'light', 'dark'], text)}
      value={draft.theme} onChange={(e) => set('theme', e.target.value as Settings['theme'])} /></fieldset>
    <fieldset><legend>{text.security}</legend><Checkbox label={text.momentaryLock} checked={draft.momentaryLock}
      onChange={(e) => set('momentaryLock', e.target.checked)} /></fieldset>
    <fieldset><legend>{text.integrations}</legend><Input label={text.integrationLabel} value={draft.integrationLabel}
      onChange={(e) => set('integrationLabel', e.target.value)} /></fieldset>
    <fieldset><legend>{text.notifications}</legend><Checkbox label={text.optIn} checked={draft.notifications}
      onChange={(e) => set('notifications', e.target.checked)} /></fieldset>
    <Controls text={text} changed={JSON.stringify(data) !== JSON.stringify(draft)} reset={() => setDraft(data)} />
  </form>;
}

function roleSeed(): Role { return { id: '', version: 0, name: '', resource: 'all', permissions: [], readOnly: false }; }

function RoleEditor({ data, selected, text, submit }: { data: WorkflowData['roles']; selected: Role; text: Text; submit: Submit }) {
  const [draft, setDraft] = useState(selected);
  const [member, setMember] = useState(data.members[0]?.id ?? '');
  const assigned = data.assignments.some((entry) => entry.roleId === selected.id && entry.memberId === member);
  return <>
    {selected.readOnly && <p>{text.readOnly}</p>}
    <form onSubmit={(event) => {
      event.preventDefault();
      if (selected.readOnly) return;
      const { id, version, name, resource, permissions } = draft;
      void submit({ action: 'save-role', value: { id, version, name, resource, permissions } });
    }}>
      <fieldset disabled={selected.readOnly}>
        <legend>{text.permissions}</legend>
        <Input label={text.name} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        <Select label={text.scope} options={choose(['all', 'articles'], text)} value={draft.resource}
          onChange={(e) => setDraft({ ...draft, resource: e.target.value as Role['resource'] })} />
        {([['recordPermissions', rolePermissions.slice(0, 3)], ['systemPermissions', rolePermissions.slice(3)]] as const)
          .map(([label, permissions]) => <fieldset key={label}><legend>{text[label]}</legend>
            {permissions.map((permission) => <Checkbox key={permission} label={text[permission]} checked={draft.permissions.includes(permission)}
              onChange={(e) => setDraft({ ...draft, permissions: e.target.checked
                ? [...draft.permissions, permission] : draft.permissions.filter((value) => value !== permission) })} />)}
          </fieldset>)}
        <Controls text={text} changed={JSON.stringify(selected) !== JSON.stringify(draft)} reset={() => setDraft(selected)} />
      </fieldset>
    </form>
    {selected.id && data.members.length > 0 && <fieldset><legend>{text.assigning}</legend>
      <Select label={text.member} value={member} options={data.members.map(({ id, name }) => ({ value: id, label: name }))}
        onChange={(e) => setMember(e.target.value)} />
      <ConfirmAction trigger={assigned ? text.revoke : text.assign} title={text.confirm} description={selected.name}
        cancel={text.cancel} confirm={assigned ? text.revoke : text.assign}
        onConfirm={() => submit({ action: assigned ? 'revoke' : 'assign', value: { roleId: selected.id, memberId: member } })} />
    </fieldset>}
  </>;
}

function contentSeed(): Content {
  // A new record starts with blank user fields in each supported language.
  const empty = '';
  return { id: '', version: 0, title: { en: empty, ar: empty }, body: { en: empty, ar: empty }, published: false };
}

function ContentEditor({ selected, history, text, submit }: {
  selected: Content; history: WorkflowData['content']['revisions'][string]; text: Text; submit: Submit;
}) {
  const [draft, setDraft] = useState(selected);
  const [language, setLanguage] = useState<ContentLocale>('en');
  const [preview, setPreview] = useState(false);
  const changed = JSON.stringify(selected) !== JSON.stringify(draft);
  return <>
    <p>{selected.published ? text.published : text.draft}</p>
    <form onSubmit={(event) => {
      event.preventDefault();
      const { id, version, title, body } = draft;
      void submit({ action: 'save-content', value: { id, version, title, body } });
    }}>
      <Select label={text.contentLocale} options={choose(contentLocales, text)} value={language}
        onChange={(e) => setLanguage(e.target.value as ContentLocale)} />
      <Input label={text.title} lang={language} dir="auto" value={draft.title[language]}
        onChange={(e) => setDraft({ ...draft, title: { ...draft.title, [language]: e.target.value } })} />
      <Textarea label={text.body} lang={language} dir="auto" value={draft.body[language]}
        onChange={(e) => setDraft({ ...draft, body: { ...draft.body, [language]: e.target.value } })} />
      <Controls text={text} changed={changed} reset={() => setDraft(selected)} />
    </form>
    <Button onClick={() => setPreview(!preview)} aria-expanded={preview}>{text.preview}</Button>
    {preview && <article aria-label={text.preview} lang={language} dir="auto"><h3>{draft.title[language]}</h3><p>{draft.body[language]}</p></article>}
    {selected.id && <ConfirmAction trigger={selected.published ? text.unpublish : text.publish} title={text.confirm}
      disabled={changed} description={selected.title[language]} cancel={text.cancel} confirm={selected.published ? text.unpublish : text.publish}
      onConfirm={() => submit({ action: selected.published ? 'unpublish' : 'publish', value: { id: selected.id, version: selected.version } })} />}
    {history?.length > 0 && <section aria-label={text.revisions}><h3>{text.revisions}</h3><ol>
      {history.map((entry) => <li key={entry.version}><bdi>{entry.title[language]}</bdi> · {entry.version} · {entry.published ? text.published : text.draft}</li>)}
    </ol></section>}
  </>;
}

function RecordPicker({ value, setValue, options, text }: {
  value: string; setValue: (id: string) => void; options: { label: string; value: string }[]; text: Text;
}) {
  return <Select label={text.select} value={value} options={[...options, { value: '', label: text.create }]}
    onChange={(event) => setValue(event.target.value)} />;
}

type Props = { workflow: WorkflowName; scope: TemplateScope; client: AdministrativeWorkflows; locale: ContentLocale };

export function AdministrativeWorkflow(props: Props) {
  return <WorkflowSession key={JSON.stringify([props.workflow, props.scope.organization, props.scope.workspace])} {...props} />;
}

function WorkflowSession({ workflow, scope, client, locale }: Props) {
  const text = copy[locale];
  const [snapshot, setSnapshot] = useState<{ name: WorkflowName; data: WorkflowData[WorkflowName] }>();
  const [loadError, setLoadError] = useState<WorkflowProblem>();
  const [notice, setNotice] = useState<WorkflowProblem | 'saved'>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState<string>();
  const pending = useRef<AbortController | null>(null);
  const { organization, workspace } = scope;
  const problem = (error: unknown) => error instanceof WorkflowFailure ? error.reason : 'unavailable';
  useEffect(() => {
    const read = new AbortController();
    setLoading(true);
    setLoadError(undefined);
    client.read({ organization, workspace }, workflow, read.signal).then((data) => {
      if (!read.signal.aborted) setSnapshot({ name: workflow, data });
    }).catch((error: unknown) => {
      if (!read.signal.aborted) { setSnapshot(undefined); setLoadError(problem(error)); }
    }).finally(() => { if (!read.signal.aborted) setLoading(false); });
    return () => { read.abort(); pending.current?.abort(); };
  }, [client, organization, workspace, workflow, revision]);

  async function submit(request: WorkflowMutation) {
    if (pending.current || loading) return;
    const operation = new AbortController();
    pending.current = operation;
    setBusy(true);
    setNotice(undefined);
    try {
      await client.mutate({ organization, workspace }, request, operation.signal);
      if (!operation.signal.aborted) {
        if ((request.action === 'save-role' || request.action === 'save-content') && !request.value.id) setSelection(undefined);
        setNotice('saved');
        setLoading(true);
        setRevision((n) => n + 1);
      }
    } catch (error) {
      if (!operation.signal.aborted) setNotice(problem(error));
    } finally {
      if (pending.current === operation) pending.current = null;
      if (!operation.signal.aborted) setBusy(false);
    }
  }

  let body: ReactNode;
  if (snapshot?.name === 'settings') {
    const data = snapshot.data as Settings;
    body = <SettingsForm key={data.version} data={data} text={text} submit={submit} />;
  } else if (snapshot?.name === 'roles') {
    const data = snapshot.data as WorkflowData['roles'];
    const id = selection ?? data.items[0]?.id ?? '';
    const role = data.items.find((item) => item.id === id) ?? roleSeed();
    body = <><RecordPicker value={role.id} setValue={setSelection} text={text}
      options={data.items.map(({ id: value, name: label }) => ({ value, label }))} />
      <RoleEditor key={`${role.id}:${role.version}`} data={data} selected={role} text={text} submit={submit} /></>;
  } else if (snapshot?.name === 'content') {
    const data = snapshot.data as WorkflowData['content'];
    const id = selection ?? data.items[0]?.id ?? '';
    const article = data.items.find((item) => item.id === id) ?? contentSeed();
    body = <><RecordPicker value={article.id} setValue={setSelection} text={text}
      options={data.items.map(({ id: value, title }) => ({ value, label: title[locale] || title.en || title.ar }))} />
      <ContentEditor key={`${article.id}:${article.version}`} selected={article} history={data.revisions[article.id] ?? []} text={text} submit={submit} /></>;
  }
  return <section aria-label={text[workflow]} lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
    <h2><Icon name={({ roles: 'roles', settings: 'settings', content: 'book' } as const)[workflow]} size={20} /> {text[workflow]}</h2>
    <p><bdi>{organization}</bdi> / <bdi>{workspace}</bdi></p>
    {loadError && <p role="alert">{text[loadError]} <Button onClick={() => setRevision((n) => n + 1)}>{text.retry}</Button></p>}
    {loading && <p role="status">{text.loading}</p>}
    {notice && <p role={notice === 'saved' ? 'status' : 'alert'}>{text[notice]}
      {notice === 'conflict' && <Button onClick={() => setRevision((n) => n + 1)}>{text.retry}</Button>}</p>}
    {body && <fieldset aria-busy={busy || loading} disabled={busy || loading}>{body}</fieldset>}
  </section>;
}
