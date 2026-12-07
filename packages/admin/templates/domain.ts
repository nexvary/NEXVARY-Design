import type { TemplateId } from './catalog';

export const states = {
  active: ['Active', 'نشط'],
  disabled: ['Disabled', 'معطّل'],
  current: ['Current session', 'الجلسة الحالية'],
  selected: ['Selected', 'محدد'],
  revoked: ['Revoked', 'ملغاة'],
  pending: ['Pending', 'قيد الانتظار'],
  expired: ['Expired', 'منتهي الصلاحية'],
  sent: ['Sent', 'مُرسلة'],
  read: ['Read', 'مقروء'],
  unread: ['Unread', 'غير مقروء'],
  connected: ['Connected', 'متصل'],
  unavailable: ['Unavailable', 'غير متاح'],
  incomplete: ['Incomplete', 'غير مكتمل'],
  scheduled: ['Scheduled', 'مجدول'],
  completed: ['Completed', 'مكتمل'],
  running: ['Running', 'قيد التنفيذ'],
  failed: ['Failed', 'فشل'],
  degraded: ['Degraded', 'متراجع'],
  unknown: ['Unknown', 'غير معروف'],
} as const;

export const fields = {
  project: ['Project', 'المشروع', 'text'],
  health: ['Project status', 'حالة المشروع', 'state'],
  period: ['Reporting period', 'فترة التقرير', 'text'],
  email: ['Email address', 'البريد الإلكتروني', 'text'],
  role: ['Role', 'الدور', 'text'],
  account: ['Account status', 'حالة الحساب', 'state'],
  language: ['Preferred language', 'اللغة المفضلة', 'text'],
  mfa: ['Multi-factor authentication', 'المصادقة متعددة العوامل', 'boolean'],
  membership: ['Membership', 'العضوية', 'state'],
  organization: ['Organization', 'المؤسسة', 'text'],
  memberCount: ['Member count', 'عدد الأعضاء', 'count'],
  invitation: ['Invitation status', 'حالة الدعوة', 'state'],
  occurredAt: ['Occurred at', 'وقت الحدث', 'time'],
  source: ['Signal source', 'مصدر الإشارة', 'text'],
  event: ['Event type', 'نوع الحدث', 'text'],
  session: ['Session status', 'حالة الجلسة', 'state'],
  read: ['Read status', 'حالة القراءة', 'state'],
  connection: ['Connection status', 'حالة الاتصال', 'state'],
  scope: ['Access scope', 'نطاق الوصول', 'text'],
  expiresAt: ['Expires at', 'وقت الانتهاء', 'time'],
  delivery: ['Delivery status', 'حالة التسليم', 'state'],
  response: ['HTTP status', 'حالة HTTP', 'count'],
  renewal: ['Renewal status', 'حالة التجديد', 'state'],
  renewsAt: ['Renewal date', 'موعد التجديد', 'time'],
  seatsUsed: ['Seats used', 'المقاعد المستخدمة', 'count'],
  seatsAvailable: ['Seat limit', 'الحد الأقصى للمقاعد', 'count'],
  sessionMinutes: ['Session duration (minutes)', 'مدة الجلسة بالدقائق', 'count'],
  missingMessages: ['Missing messages', 'الرسائل غير المترجمة', 'count'],
  readiness: ['Translation readiness', 'جاهزية الترجمة', 'percent'],
  path: ['Folder', 'المجلد', 'text'],
  mediaType: ['Media type', 'نوع الوسائط', 'text'],
  exportState: ['Export availability', 'توفر التصدير', 'state'],
  unit: ['Measurement unit', 'وحدة القياس', 'text'],
  points: ['Data points', 'نقاط البيانات', 'count'],
  updatedAt: ['Updated at', 'آخر تحديث', 'time'],
  priority: ['Priority', 'الأولوية', 'text'],
  description: ['Description', 'الوصف', 'text'],
  progress: ['Progress', 'التقدم', 'progress'],
  installed: ['Installed version', 'الإصدار المثبت', 'text'],
  available: ['Available version', 'الإصدار المتاح', 'text'],
  channel: ['Release channel', 'قناة الإصدار', 'text'],
  scheduledAt: ['Scheduled for', 'الموعد المجدول', 'time'],
  completedAt: ['Completed at', 'وقت الاكتمال', 'time'],
  operation: ['Operation status', 'حالة العملية', 'state'],
  version: ['Previous version', 'الإصدار السابق', 'text'],
  endpoint: ['Endpoint health', 'سلامة نقطة الاتصال', 'state'],
  maintenance: ['Maintenance enabled', 'وضع الصيانة مفعّل', 'boolean'],
} as const;

export const actions = {
  'enable-account': ['Enable account', 'فعّل الحساب', 'none'],
  'disable-account': ['Disable account', 'عطّل الحساب', 'none'],
  'switch-organization': ['Switch organization', 'بدّل المؤسسة', 'none'],
  'switch-workspace': ['Switch workspace', 'بدّل مساحة العمل', 'none'],
  'request-team-review': ['Request team review', 'اطلب مراجعة الفريق', 'none'],
  'invite-member': ['Send invitation', 'أرسل الدعوة', 'email'],
  'revoke-session': ['Revoke session', 'ألغِ الجلسة', 'none'],
  'mark-read': ['Mark as read', 'عيّن كمقروء', 'none'],
  'mark-unread': ['Mark as unread', 'عيّن كغير مقروء', 'none'],
  'validate-integration': ['Validate connection', 'تحقّق من الاتصال', 'none'],
  'review-delivery': ['Review delivery', 'راجع التسليم', 'none'],
  'preview-policy': ['Preview policy change', 'عاين تغيير السياسة', 'policy'],
  'open-folder': ['Open folder', 'افتح المجلد', 'none'],
  'upload-file': ['Upload file', 'ارفع ملفًا', 'file'],
  'export-report': ['Request export', 'اطلب التصدير', 'none'],
  'restore-backup': ['Restore backup', 'استعد النسخة الاحتياطية', 'none'],
  'rollback-release': ['Roll back release', 'تراجع عن الإصدار', 'none'],
  'enable-maintenance': ['Enable maintenance', 'فعّل الصيانة', 'none'],
  'disable-maintenance': ['Disable maintenance', 'عطّل الصيانة', 'none'],
} as const;

type FieldKind = typeof fields[keyof typeof fields][2];
type ValueByKind = { text: string; count: number; time: string; boolean: boolean; percent: number; progress: number; state: keyof typeof states };
export type TemplateField = keyof typeof fields;
export type TemplateFacts = { [K in TemplateField]?: ValueByKind[typeof fields[K][2]] };
export type TemplateAction = keyof typeof actions;
type Inputs = { email: { email: string }; file: { file: File }; policy: { sessionMinutes: number; mfa: boolean }; none: undefined };
export type TemplateActionRequest = {
  [K in TemplateAction]: { action: K; recordId: string; template: TemplateId; input: Inputs[typeof actions[K][2]] }
}[TemplateAction];

type Definition = {
  fields: readonly TemplateField[];
  actions?: readonly TemplateAction[];
  filter?: TemplateField;
  sort?: 'occurredAt';
};

export const domains: Partial<Record<TemplateId, Definition>> = {
  dashboard: { fields: ['project', 'health', 'period'] },
  users: { fields: ['role', 'account'], actions: ['enable-account', 'disable-account'], filter: 'account' },
  'user-details': { fields: ['email', 'role', 'language', 'mfa'] },
  organizations: { fields: ['membership'], actions: ['switch-organization'] },
  workspaces: { fields: ['organization', 'membership'], actions: ['switch-workspace'] },
  teams: { fields: ['memberCount', 'operation'], actions: ['request-team-review'] },
  members: { fields: ['email', 'invitation'], actions: ['invite-member'] },
  activity: { fields: ['occurredAt', 'event'], sort: 'occurredAt' },
  'security-logs': { fields: ['source', 'occurredAt'], sort: 'occurredAt' },
  audit: { fields: ['event', 'occurredAt', 'source'], sort: 'occurredAt', filter: 'event' },
  sessions: { fields: ['session', 'occurredAt'], actions: ['revoke-session'] },
  notifications: { fields: ['read', 'occurredAt'], actions: ['mark-read', 'mark-unread'], filter: 'read' },
  integrations: { fields: ['connection', 'updatedAt'], actions: ['validate-integration'], filter: 'connection' },
  'api-keys': { fields: ['scope', 'expiresAt', 'updatedAt'] },
  webhooks: { fields: ['delivery', 'response', 'occurredAt'], actions: ['review-delivery'], filter: 'delivery' },
  subscriptions: { fields: ['renewal', 'renewsAt'], filter: 'renewal' },
  licenses: { fields: ['seatsUsed', 'seatsAvailable', 'expiresAt', 'renewal'] },
  'security-settings': { fields: ['sessionMinutes', 'mfa'], actions: ['preview-policy'] },
  languages: { fields: ['readiness', 'missingMessages'] },
  files: { fields: ['path', 'mediaType'], actions: ['open-folder', 'upload-file'] },
  reports: { fields: ['period', 'exportState'], actions: ['export-report'], filter: 'period' },
  analytics: { fields: ['source', 'unit', 'points', 'updatedAt'] },
  support: { fields: ['priority', 'operation', 'description'], filter: 'operation' },
  deployments: { fields: ['operation', 'progress', 'updatedAt'] },
  updates: { fields: ['installed', 'available', 'channel'] },
  backups: { fields: ['scheduledAt', 'completedAt', 'operation'], filter: 'operation' },
  recovery: { fields: ['version', 'operation'], actions: ['restore-backup', 'rollback-release'] },
  'service-status': { fields: ['endpoint', 'updatedAt'], filter: 'endpoint' },
  maintenance: { fields: ['maintenance', 'scheduledAt'], actions: ['enable-maintenance', 'disable-maintenance'] },
};

export function validFact(field: TemplateField, value: unknown): value is NonNullable<TemplateFacts[TemplateField]> {
  const kind: FieldKind = fields[field][2];
  if (kind === 'text') return typeof value === 'string' && value.trim().length > 0 && value.length <= 300;
  if (kind === 'state') return typeof value === 'string' && Object.hasOwn(states, value);
  if (kind === 'time') return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(value) && Number.isFinite(Date.parse(value));
  if (kind === 'boolean') return typeof value === 'boolean';
  if (field === 'response') return typeof value === 'number' && Number.isInteger(value) && value >= 100 && value <= 599;
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && (kind === 'count' || value <= 100);
}

export function safeFacts(template: TemplateId, input: TemplateFacts | undefined): TemplateFacts | undefined {
  const definition = domains[template];
  if (!input || !definition) return undefined;
  return Object.fromEntries(definition.fields.flatMap((key) => validFact(key, input[key]) ? [[key, input[key]]] : []));
}
