import { localizeTemplate, templateCatalog, type TemplateId, type TemplateLocale } from '../../../packages/admin/templates/catalog';
import { TemplateActionError } from '../../../packages/admin/templates/domain-view';
import type { TemplateActionRequest, TemplateFacts } from '../../../packages/admin/templates/domain';
import type { TemplateRecord } from '../../../packages/admin/templates/template';

type Sample = { id: string; label: readonly [string, string]; facts: TemplateFacts; actions?: TemplateRecord['actions'] };
type Scope = { organization: 'north' | 'south'; workspace: string };
const first = '2026-01-01T10:42:00.000Z';
const second = '2026-01-02T10:42:00.000Z';
const third = '2026-01-03T10:42:00.000Z';

const examples: Partial<Record<TemplateId, readonly Sample[]>> = {
  dashboard: [{ id: 'overview', label: ['Workspace health summary', 'ملخص سلامة مساحة العمل'],
    facts: { project: 'North Studio', health: 'active', period: 'Jan 1–3' } }],
  users: [
    { id: 'editor', label: ['Example editor', 'محرر تجريبي'], facts: { role: 'Editor', account: 'active' }, actions: ['disable-account'] },
    { id: 'reviewer', label: ['Example reviewer', 'مراجع تجريبي'], facts: { role: 'Reviewer', account: 'disabled' }, actions: ['enable-account'] },
  ],
  'user-details': [{ id: 'editor', label: ['Example editor', 'محرر تجريبي'],
    facts: { email: 'editor@example.invalid', role: 'Editor', language: 'ar', mfa: true } }],
  organizations: [
    { id: 'north', label: ['Example North', 'مثال الشمال'], facts: { membership: 'active' }, actions: ['switch-organization'] },
    { id: 'south', label: ['Example South', 'مثال الجنوب'], facts: { membership: 'active' }, actions: ['switch-organization'] },
    { id: 'revoked', label: ['Revoked example', 'مثال العضوية الملغاة'], facts: { membership: 'revoked' }, actions: ['switch-organization'] },
  ],
  workspaces: [
    { id: 'editorial', label: ['Editorial workspace', 'مساحة التحرير'], facts: { organization: 'Example North', membership: 'active' }, actions: ['switch-workspace'] },
    { id: 'research', label: ['Research workspace', 'مساحة البحث'], facts: { organization: 'Example South', membership: 'active' }, actions: ['switch-workspace'] },
  ],
  teams: [{ id: 'team', label: ['Example research team', 'فريق البحث التجريبي'],
    facts: { memberCount: 0, operation: 'active' }, actions: ['request-team-review'] }],
  members: [{ id: 'invitation', label: ['Example invitation', 'دعوة تجريبية'],
    facts: { invitation: 'pending' }, actions: ['invite-member'] }],
  activity: [
    { id: 'created', label: ['First event', 'الحدث الأول'], facts: { occurredAt: first, event: 'Created' } },
    { id: 'edited', label: ['Latest event', 'آخر حدث'], facts: { occurredAt: second, event: 'Edited' } },
  ],
  'security-logs': [
    { id: 'known', label: ['Example sign-in signal', 'إشارة دخول تجريبية'], facts: { source: 'Sample identity provider', occurredAt: second } },
    { id: 'unknown', label: ['Unattributed signal', 'إشارة دون مصدر معروف'], facts: { occurredAt: first } },
  ],
  audit: [
    { id: 'edit', label: ['Policy edited', 'تعديل السياسة'], facts: { event: 'Change', occurredAt: second, source: 'Sample audit service' } },
    { id: 'read', label: ['Report viewed', 'عرض التقرير'], facts: { event: 'Read', occurredAt: first, source: 'Sample audit service' } },
  ],
  sessions: [
    { id: 'current', label: ['Current device', 'الجهاز الحالي'], facts: { session: 'current', occurredAt: second }, actions: ['revoke-session'] },
    { id: 'other', label: ['Other device', 'جهاز آخر'], facts: { session: 'active', occurredAt: first }, actions: ['revoke-session'] },
    { id: 'managed', label: ['Managed device', 'جهاز مُدار'], facts: { session: 'active', occurredAt: first }, actions: ['revoke-session'] },
  ],
  notifications: [{ id: 'notice', label: ['Example release notice', 'إشعار إصدار تجريبي'],
    facts: { read: 'unread', occurredAt: second }, actions: ['mark-read'] }],
  integrations: [
    { id: 'reporting', label: ['Reporting adapter', 'محوّل التقارير'], facts: { connection: 'connected', updatedAt: second }, actions: ['validate-integration'] },
    { id: 'inventory', label: ['Inventory adapter', 'محوّل المخزون'], facts: { connection: 'pending' }, actions: ['validate-integration'] },
    { id: 'archive', label: ['Archive adapter', 'محوّل الأرشيف'], facts: { connection: 'unavailable' } },
  ],
  'api-keys': [{ id: 'reporting', label: ['Example key label', 'اسم مفتاح تجريبي'],
    facts: { scope: 'reports:read', expiresAt: third, updatedAt: first } }],
  webhooks: [
    { id: 'delivery', label: ['Completed delivery', 'تسليم مكتمل'], facts: { delivery: 'completed', response: 204, occurredAt: second }, actions: ['review-delivery'] },
    { id: 'pending', label: ['Pending delivery', 'تسليم قيد الانتظار'], facts: { delivery: 'pending' }, actions: ['review-delivery'] },
  ],
  subscriptions: [
    { id: 'enterprise', label: ['Enterprise plan', 'الخطة المؤسسية'], facts: { renewal: 'pending', renewsAt: third } },
    { id: 'standard', label: ['Standard plan', 'الخطة القياسية'], facts: { renewal: 'expired', renewsAt: first } },
  ],
  licenses: [
    { id: 'studio', label: ['Studio license', 'ترخيص الاستوديو'], facts: { seatsUsed: 4, seatsAvailable: 10, expiresAt: third, renewal: 'active' } },
    { id: 'archive', label: ['Archive license', 'ترخيص الأرشيف'], facts: { seatsUsed: 0, seatsAvailable: 6, expiresAt: first, renewal: 'expired' } },
  ],
  'security-settings': [{ id: 'session-policy', label: ['Session policy', 'سياسة الجلسة'],
    facts: { sessionMinutes: 30, mfa: true }, actions: ['preview-policy'] }],
  languages: [{ id: 'ar', label: ['Arabic catalog', 'فهرس اللغة العربية'], facts: { readiness: 75, missingMessages: 12 } }],
  files: [{ id: 'reports', label: ['Reports folder', 'مجلد التقارير'], facts: { path: '/reports', mediaType: 'Folder' },
    actions: ['open-folder', 'upload-file'] }],
  reports: [
    { id: 'weekly', label: ['Weekly activity', 'النشاط الأسبوعي'], facts: { period: 'Week', exportState: 'active' }, actions: ['export-report'] },
    { id: 'daily', label: ['Daily activity', 'النشاط اليومي'], facts: { period: 'Day', exportState: 'unavailable' }, actions: ['export-report'] },
  ],
  analytics: [{ id: 'usage', label: ['Example usage trend', 'اتجاه استخدام تجريبي'],
    facts: { source: 'Sample analytics adapter', unit: 'Events', points: 12, updatedAt: second } }],
  support: [{ id: 'ticket', label: ['Example ticket', 'تذكرة تجريبية'],
    facts: { priority: 'Standard', operation: 'pending', description: 'Example workspace request' } }],
  deployments: [{ id: 'staging', label: ['Staging deployment', 'نشر مرحلي'],
    facts: { operation: 'running', progress: 45, updatedAt: second } }],
  updates: [{ id: 'preview', label: ['Example release candidate', 'إصدار تجريبي مرشح'],
    facts: { installed: '1.0.0', available: '1.1.0-beta.1', channel: 'Beta' } }],
  backups: [
    { id: 'daily', label: ['Scheduled backup', 'نسخ احتياطي مجدول'], facts: { scheduledAt: third, operation: 'scheduled' } },
    { id: 'prior', label: ['Previous completed backup', 'نسخ احتياطي مكتمل سابقًا'], facts: { completedAt: first, operation: 'completed' } },
    { id: 'latest', label: ['Last backup attempt', 'آخر محاولة نسخ احتياطي'], facts: { operation: 'failed', completedAt: second } },
  ],
  recovery: [{ id: 'checkpoint', label: ['Example checkpoint', 'نقطة استعادة تجريبية'], facts: { version: '0.9.0', operation: 'active' },
    actions: ['restore-backup', 'rollback-release'] }],
  'service-status': [
    { id: 'report', label: ['Reporting worker', 'عامل التقارير'], facts: { endpoint: 'degraded', updatedAt: second } },
    { id: 'queue', label: ['Queue worker', 'عامل قائمة الانتظار'], facts: { endpoint: 'unknown' } },
  ],
  maintenance: [{ id: 'window', label: ['Example outage window', 'نافذة توقف تجريبية'],
    facts: { maintenance: false, scheduledAt: third }, actions: ['enable-maintenance'] }],
};

export function createDomainExamples() {
  const edits = new Map<string, { facts: TemplateFacts; actions?: TemplateRecord['actions'] }>();
  let folderOpened = false;
  let names: string[] = [];

  function rows(template: TemplateId, scope: Scope): readonly Sample[] | undefined {
    const records = examples[template];
    if (template === 'workspaces') return records?.filter(({ id }) => id === (scope.organization === 'north' ? 'editorial' : 'research'));
    if (template === 'files' && (folderOpened || names.length)) return [
      ...records ?? [],
      ...names.map((name, index): Sample => ({ id: `upload-${index}`, label: [name, name], facts: { path: '/reports', mediaType: 'text/plain' } })),
    ];
    return records;
  }

  function records(template: TemplateId, locale: TemplateLocale, scope: Scope, stale: boolean): TemplateRecord[] | undefined {
    return rows(template, scope)?.map((record) => {
      const patch = edits.get(`${scope.organization}:${template}:${record.id}`);
      const facts = { ...record.facts, ...patch?.facts };
      if (template === 'workspaces' && scope.workspace === record.id) facts.membership = 'selected';
      if (template === 'organizations' && scope.organization === record.id) facts.membership = 'selected';
      if (template === 'analytics' && stale) delete facts.points;
      if (template === 'deployments' && stale) Object.assign(facts, { operation: 'pending', progress: 0, updatedAt: first });
      return {
        id: record.id, label: localizeTemplate(record.label, locale), context: localizeTemplate(templateCatalog[template].record, locale),
        status: 'ready', facts, actions: patch?.actions ?? record.actions,
      };
    });
  }

  function perform(request: TemplateActionRequest, allowed: boolean, scope: Scope, changeScope: (scope: Scope) => void, signal: AbortSignal) {
    signal.throwIfAborted();
    const { template, action, recordId } = request;
    const row = records(template, 'en', scope, false)?.find(({ id }) => id === recordId);
    if (!allowed || !row?.actions?.includes(action) || row.status === 'unavailable') throw new TemplateActionError('denied');
    const key = `${scope.organization}:${template}:${recordId}`;
    const update = (facts: TemplateFacts, next?: TemplateRecord['actions']) => {
      const prior = edits.get(key);
      edits.set(key, { facts: { ...prior?.facts, ...facts }, actions: next ?? prior?.actions });
    };
    switch (action) {
      case 'enable-account': update({ account: 'active' }, ['disable-account']); break;
      case 'disable-account': update({ account: 'disabled' }, ['enable-account']); break;
      case 'switch-organization':
        if (row.facts?.membership === 'revoked' || (recordId !== 'north' && recordId !== 'south')) throw new TemplateActionError('denied');
        changeScope({ organization: recordId, workspace: '' });
        break;
      case 'switch-workspace': changeScope({ ...scope, workspace: recordId }); break;
      case 'request-team-review': update({ operation: 'pending' }, []); break;
      case 'invite-member':
        if (!/^[^@\s]+@example\.invalid$/.test(request.input.email)) throw new TemplateActionError('invalid');
        update({ invitation: 'sent', email: request.input.email }, []);
        break;
      case 'revoke-session':
        if (row.facts?.session === 'current' || recordId === 'managed') throw new TemplateActionError('denied');
        update({ session: 'revoked' }, []);
        break;
      case 'mark-read': update({ read: 'read' }, ['mark-unread']); break;
      case 'mark-unread': update({ read: 'unread' }, ['mark-read']); break;
      case 'validate-integration': update({ connection: 'connected', updatedAt: third }); break;
      case 'review-delivery':
        if (row.facts?.delivery === 'pending') throw new TemplateActionError('invalid');
        break;
      case 'preview-policy':
        if (!Number.isInteger(request.input.sessionMinutes) || request.input.sessionMinutes < 5 ||
          request.input.sessionMinutes > 1440 || typeof request.input.mfa !== 'boolean') throw new TemplateActionError('invalid');
        return { preview: request.input };
      case 'open-folder':
        folderOpened = true;
        if (!names.length) names = ['notes.txt'];
        break;
      case 'upload-file':
        if (request.input.file.type !== 'text/plain' || request.input.file.size > 1024 * 1024 ||
          !/^[a-z0-9_-]{1,100}\.txt$/i.test(request.input.file.name)) throw new TemplateActionError('invalid');
        if (!names.includes(request.input.file.name)) names = [...names, request.input.file.name];
        break;
      case 'export-report':
        if (row.facts?.exportState !== 'active') throw new TemplateActionError('denied');
        update({ exportState: 'pending' }, []);
        break;
      case 'restore-backup': update({ operation: 'pending' }, ['rollback-release']); break;
      case 'rollback-release': update({ operation: 'running' }, ['restore-backup']); break;
      case 'enable-maintenance': update({ maintenance: true }, ['disable-maintenance']); break;
      case 'disable-maintenance': update({ maintenance: false }, ['enable-maintenance']); break;
    }
  }

  return { records, perform };
}
