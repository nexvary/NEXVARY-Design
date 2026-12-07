import type { IconName } from '@nexvary/icons';

export type TemplateLocale = 'en' | 'ar';
type Text = readonly [en: string, ar: string];

export const templateDomains = {
  overview: ['Overview & reporting', 'النظرة العامة والتقارير'],
  access: ['Identity & collaboration', 'الهوية والتعاون'],
  monitoring: ['Monitoring & integrations', 'المراقبة والتكاملات'],
  commerce: ['Billing & subscriptions', 'الفوترة والاشتراكات'],
  content: ['Content & support', 'المحتوى والدعم'],
  operations: ['System & operations', 'النظام والعمليات'],
} as const;

type Definition = {
  domain: keyof typeof templateDomains;
  icon: IconName;
  title: Text;
  record: Text;
  context: Text;
  display: 'summary' | 'collection' | 'settings';
};

function define(domain: Definition['domain'], icon: IconName, title: Text, record: Text, context: Text,
  display: Definition['display'] = 'collection'): Definition {
  return { domain, icon, title, record, context, display };
}

export const templateCatalog = {
  dashboard: define('overview', 'dashboard', ['Main Dashboard', 'لوحة المعلومات الرئيسية'], ['Daily workspace activity', 'نشاط مساحة العمل اليومي'], ['Reporting period', 'فترة التقرير'], 'summary'),
  users: define('access', 'users', ['Users Management', 'إدارة المستخدمين'], ['Sample administrator', 'مسؤول تجريبي'], ['Workspace role', 'دور مساحة العمل']),
  'user-details': define('access', 'user', ['User Details', 'تفاصيل المستخدم'], ['Example account profile', 'ملف حساب تجريبي'], ['Account state', 'حالة الحساب'], 'summary'),
  roles: define('access', 'roles', ['Roles and Permissions', 'الأدوار والصلاحيات'], ['Workspace reviewer', 'مراجع مساحة العمل'], ['Capability scope', 'نطاق الصلاحيات']),
  organizations: define('access', 'building', ['Organizations', 'المؤسسات'], ['Example North organization', 'مؤسسة الشمال التجريبية'], ['Membership state', 'حالة العضوية']),
  workspaces: define('access', 'layers', ['Workspaces', 'مساحات العمل'], ['Editorial workspace', 'مساحة التحرير'], ['Organization', 'المؤسسة']),
  teams: define('access', 'users', ['Teams', 'الفرق'], ['Example research team', 'فريق البحث التجريبي'], ['Team members', 'أعضاء الفريق']),
  members: define('access', 'mail', ['Members', 'الأعضاء'], ['Sample member invitation', 'دعوة عضو تجريبي'], ['Invitation state', 'حالة الدعوة']),
  activity: define('monitoring', 'pulse', ['Activity Logs', 'سجلات النشاط'], ['Sample workspace activity', 'نشاط مساحة عمل تجريبي'], ['Event time', 'وقت الحدث']),
  'security-logs': define('monitoring', 'shield', ['Security Logs', 'سجلات الأمان'], ['Example sign-in signal', 'إشارة دخول تجريبية'], ['Signal source', 'مصدر الإشارة']),
  audit: define('monitoring', 'audit', ['Audit Logs', 'سجلات التدقيق'], ['Sample policy review', 'مراجعة سياسة تجريبية'], ['Audit context', 'سياق التدقيق']),
  sessions: define('access', 'device', ['Sessions', 'الجلسات'], ['Example desktop session', 'جلسة حاسوب تجريبية'], ['Last activity', 'آخر نشاط']),
  notifications: define('monitoring', 'bell', ['Notifications', 'الإشعارات'], ['Example release notice', 'إشعار إصدار تجريبي'], ['Delivery state', 'حالة التسليم']),
  integrations: define('monitoring', 'integration', ['Integrations', 'التكاملات'], ['Example reporting adapter', 'محوّل تقارير تجريبي'], ['Connection state', 'حالة الاتصال']),
  'api-keys': define('monitoring', 'key', ['API Keys', 'مفاتيح API'], ['Example key label', 'اسم مفتاح تجريبي'], ['Access scope', 'نطاق الوصول']),
  webhooks: define('monitoring', 'network', ['Webhooks', 'Webhooks'], ['Example event subscription', 'اشتراك حدث تجريبي'], ['Delivery status', 'حالة التسليم']),
  billing: define('commerce', 'money', ['Billing', 'الفوترة'], ['Example invoice', 'فاتورة تجريبية'], ['Invoice amount', 'مبلغ الفاتورة']),
  subscriptions: define('commerce', 'calendar', ['Subscriptions', 'الاشتراكات'], ['Example enterprise plan', 'خطة مؤسسية تجريبية'], ['Renewal period', 'فترة التجديد']),
  licenses: define('commerce', 'certificate', ['License Management', 'إدارة التراخيص'], ['Example workspace license', 'ترخيص مساحة عمل تجريبي'], ['Seat allocation', 'تخصيص المقاعد']),
  'system-settings': define('operations', 'settings', ['System Settings', 'إعدادات النظام'], ['Example instance preferences', 'تفضيلات نسخة تجريبية'], ['Configuration state', 'حالة الإعدادات'], 'settings'),
  'security-settings': define('operations', 'lock', ['Security Settings', 'إعدادات الأمان'], ['Example session policy', 'سياسة جلسات تجريبية'], ['Approval state', 'حالة الاعتماد'], 'settings'),
  languages: define('content', 'language', ['Language Management', 'إدارة اللغات'], ['English and Arabic', 'الإنجليزية والعربية'], ['Translation readiness', 'جاهزية الترجمة']),
  files: define('content', 'folder', ['File Manager', 'مدير الملفات'], ['example-report.txt', 'example-report.txt'], ['File type', 'نوع الملف']),
  reports: define('overview', 'file', ['Reports', 'التقارير'], ['Example activity report', 'تقرير نشاط تجريبي'], ['Time range', 'النطاق الزمني']),
  analytics: define('overview', 'analytics', ['Analytics', 'التحليلات'], ['Example usage trend', 'اتجاه استخدام تجريبي'], ['Data freshness', 'حداثة البيانات'], 'summary'),
  support: define('content', 'chat', ['Support Tickets', 'تذاكر الدعم'], ['Example support case', 'حالة دعم تجريبية'], ['Queue state', 'حالة قائمة الانتظار']),
  content: define('content', 'book', ['Content Management', 'إدارة المحتوى'], ['Example landing page', 'صفحة رئيسية تجريبية'], ['Publishing state', 'حالة النشر']),
  deployments: define('operations', 'deploy', ['Deployment Management', 'إدارة النشر'], ['Example frontend deployment', 'عملية نشر واجهة تجريبية'], ['Deployment environment', 'بيئة النشر']),
  updates: define('operations', 'package', ['Update Center', 'مركز التحديثات'], ['Example release candidate', 'إصدار تجريبي مرشح'], ['Release channel', 'قناة الإصدار']),
  backups: define('operations', 'backup', ['Backup Management', 'إدارة النسخ الاحتياطي'], ['Example snapshot', 'لقطة تجريبية'], ['Backup schedule', 'جدول النسخ الاحتياطي']),
  recovery: define('operations', 'restore', ['Recovery and Rollback', 'الاستعادة والتراجع'], ['Example recovery checkpoint', 'نقطة استعادة تجريبية'], ['Prior version', 'الإصدار السابق']),
  'system-health': define('operations', 'pulse', ['System Health', 'سلامة النظام'], ['Example readiness probe', 'فحص جاهزية تجريبي'], ['Probe source', 'مصدر الفحص'], 'summary'),
  'service-status': define('operations', 'service', ['Service Status', 'حالة الخدمات'], ['Example worker', 'عامل تجريبي'], ['Availability', 'التوافر']),
  maintenance: define('operations', 'flag', ['Maintenance Mode', 'وضع الصيانة'], ['Example outage window', 'نافذة توقف تجريبية'], ['Scheduled window', 'النافذة المجدولة'], 'settings'),
} as const;

export type TemplateId = keyof typeof templateCatalog;
export const localizeTemplate = (value: Text, locale: TemplateLocale) => value[locale === 'ar' ? 1 : 0];
