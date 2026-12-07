import {
  rolePermissions, WorkflowFailure, type AdministrativeWorkflows, type Content, type Role, type Settings, type WorkflowData,
} from '../../../packages/admin/workflows/workflow-contract';

export type Json = Record<string, unknown>;
export const object = (value: unknown): value is Json => !!value && typeof value === 'object' && !Array.isArray(value);
const key = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,80}$/.test(value);
export const member = (value: unknown, options: readonly string[]): value is string => typeof value === 'string' && options.includes(value);
const text = (value: unknown, min: number, max: number): value is string =>
  typeof value === 'string' && value.trim().length >= min && value.length <= max;
const pair = (value: unknown, max: number): value is Content['title'] => object(value) && text(value.en, 0, max) && text(value.ar, 0, max);
const version = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;


type ScopeData = WorkflowData;

export function studio(name: string): ScopeData {
  return {
    roles: {
      items: [{ id: 'reader', version: 1, name: 'Reader', resource: 'all', permissions: ['records.read'], readOnly: true }],
      assignments: [], members: [{ id: 'editor', name: `${name} editor` }],
    },
    settings: { id: 'settings', version: 1, name, locale: 'en', theme: 'system', momentaryLock: true,
      integrationLabel: 'Demo integration', notifications: true },
    content: {
      items: [{ id: 'welcome', version: 1, title: { en: `${name} draft`, ar: 'مسودة تجريبية' }, body: { en: 'Welcome', ar: 'مرحبًا' }, published: false }],
      revisions: {},
    },
  };
}

export function applySampleMutation(store: ScopeData, input: Json, actor: { write: boolean; publish: boolean }, randomUUID: () => string) {
  const value = input.value;
  const action = input.action;
  if (!object(value)) return 422;
  if (!actor.write || ((action === 'publish' || action === 'unpublish') && !actor.publish)) return 403;
  if (action === 'save-settings') {
    if (!text(value.name, 2, 100) || !member(value.locale, ['en', 'ar']) ||
      !member(value.theme, ['light', 'dark', 'system']) || !text(value.integrationLabel, 0, 120) ||
      typeof value.momentaryLock !== 'boolean' || typeof value.notifications !== 'boolean' || value.id !== 'settings') return 422;
    if (store.settings.version !== value.version) return 409;
    store.settings = { id: 'settings', version: store.settings.version + 1, name: value.name.trim(),
      locale: value.locale as Settings['locale'], theme: value.theme as Settings['theme'], momentaryLock: value.momentaryLock,
      integrationLabel: value.integrationLabel, notifications: value.notifications };
    return 204;
  }
  if (action === 'assign' || action === 'revoke') {
    if (!store.roles.items.some((role) => role.id === value.roleId) || !store.roles.members.some((entry) => entry.id === value.memberId)) return 403;
    const present = store.roles.assignments.some((entry) => entry.memberId === value.memberId && entry.roleId === value.roleId);
    if (action === 'assign' && !present) store.roles.assignments.push({ memberId: value.memberId as string, roleId: value.roleId as string });
    if (action === 'revoke' && present) store.roles.assignments = store.roles.assignments.filter(
      (entry) => entry.memberId !== value.memberId || entry.roleId !== value.roleId);
    return 204;
  }
  if (action === 'save-role') {
    if ((value.id !== '' && !key(value.id)) || !version(value.version) || !text(value.name, 2, 100) ||
      !member(value.resource, ['all', 'articles']) || !Array.isArray(value.permissions) ||
      value.permissions.length > rolePermissions.length || value.permissions.some((item) => !member(item, rolePermissions))) return 422;
    const existing = store.roles.items.find((entry) => entry.id === value.id);
    if (value.id && (!existing || existing.readOnly)) return 403;
    if (value.version !== (existing?.version ?? 0)) return 409;
    const role: Role = { id: existing?.id ?? randomUUID(), version: (existing?.version ?? 0) + 1,
      name: value.name.trim(), resource: value.resource as Role['resource'], permissions: [...new Set(value.permissions)], readOnly: false };
    store.roles.items = [...store.roles.items.filter((entry) => entry.id !== role.id), role];
    return 204;
  }
  if (action === 'save-content' || action === 'publish' || action === 'unpublish') {
    if ((value.id !== '' && !key(value.id)) || !version(value.version)) return 422;
    const previous = store.content.items.find((entry) => entry.id === value.id);
    if ((value.id || action !== 'save-content') && !previous) return 403;
    if (value.version !== (previous?.version ?? 0)) return 409;
    let current: Content;
    if (action === 'save-content') {
      if (!pair(value.title, 100) || !pair(value.body, 2500) || ![value.title.en, value.title.ar].some((title) => title.trim())) return 422;
      current = { id: previous?.id ?? randomUUID(), version: (previous?.version ?? 0) + 1,
        title: { en: value.title.en, ar: value.title.ar }, body: { en: value.body.en, ar: value.body.ar }, published: false };
    } else {
      const article = previous!;
      if (action === 'publish' && !(['en', 'ar'] as const).some((locale) => article.title[locale].trim() && article.body[locale].trim())) return 422;
      current = { ...article, version: article.version + 1, published: action === 'publish' };
    }
    store.content.items = [...store.content.items.filter((entry) => entry.id !== current.id), current];
    (store.content.revisions[current.id] ??= []).unshift({ version: current.version, title: current.title, published: current.published });
    return 204;
  }
  return 422;
}

export const sampleScope = { organization: 'example-org', workspace: 'example-workspace' };

export function createWorkflowSample(): AdministrativeWorkflows {
  const store = studio('Example workspace');
  function authorize(scope: typeof sampleScope, signal: AbortSignal) {
    signal.throwIfAborted();
    if (scope.organization !== sampleScope.organization || scope.workspace !== sampleScope.workspace) {
      throw new WorkflowFailure('denied');
    }
  }

  return {
    async read(scope, workflow, signal) {
      authorize(scope, signal);
      return structuredClone(store[workflow]);
    },
    async mutate(scope, change, signal) {
      authorize(scope, signal);
      const status = applySampleMutation(store, change, { write: true, publish: true }, () => globalThis.crypto.randomUUID());
      if (status !== 204) throw new WorkflowFailure(status === 403 ? 'denied' : status === 409 ? 'conflict' : 'invalid');
    },
  };
}
