export const settingsFields = ['name', 'locale', 'theme', 'momentaryLock', 'integrationLabel', 'notifications'] as const;
export const rolePermissions = ['records.read', 'records.edit', 'records.publish', 'settings.read'] as const;
export type RolePermission = typeof rolePermissions[number];
export const contentLocales = ['en', 'ar'] as const;
export type ContentLocale = typeof contentLocales[number];
export type TemplateScope = { organization: string; workspace: string };
export type Versioned = { id: string; version: number };

export type Role = Versioned & {
  name: string; resource: 'all' | 'articles'; permissions: RolePermission[]; readOnly: boolean;
};
export type RoleAssignment = { roleId: string; memberId: string };
export type Settings = Versioned & {
  name: string; locale: ContentLocale; theme: 'light' | 'dark' | 'system';
  momentaryLock: boolean; integrationLabel: string; notifications: boolean;
};
export type Content = Versioned & {
  title: Record<ContentLocale, string>; body: Record<ContentLocale, string>; published: boolean;
};
export type PublicationRevision = { version: number; title: Record<ContentLocale, string>; published: boolean };
export type WorkflowData = {
  roles: { items: Role[]; assignments: RoleAssignment[]; members: { id: string; name: string }[] };
  settings: Settings;
  content: { items: Content[]; revisions: Record<string, PublicationRevision[]> };
};
export type WorkflowName = keyof WorkflowData;

export type WorkflowMutation =
  | { action: 'save-role'; value: Omit<Role, 'readOnly'> }
  | { action: 'assign' | 'revoke'; value: RoleAssignment }
  | { action: 'save-settings'; value: Settings }
  | { action: 'save-content'; value: Omit<Content, 'published'> }
  | { action: 'publish' | 'unpublish'; value: Versioned };

export type WorkflowProblem = 'denied' | 'invalid' | 'conflict' | 'unavailable';
export class WorkflowFailure extends Error {
  constructor(readonly reason: WorkflowProblem) { super(reason); }
}

export interface AdministrativeWorkflows {
  read<K extends WorkflowName>(scope: TemplateScope, workflow: K, signal: AbortSignal): Promise<WorkflowData[K]>;
  mutate(scope: TemplateScope, mutation: WorkflowMutation, signal: AbortSignal): Promise<void>;
}
