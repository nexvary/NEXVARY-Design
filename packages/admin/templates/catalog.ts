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
  title: Text;
  record: Text;
  context: Text;
  display: 'summary' | 'collection' | 'settings';
};

function define(domain: Definition['domain'], title: Text, record: Text, context: Text,
  display: Definition['display'] = 'collection'): Definition {
  return { domain, title, record, context, display };
}

export const templateCatalog = {
  dashboard: define('overview', ['Main Dashboard', 'لوحة المعلومات الرئيسية'], ['Daily workspace activity', 'نشاط مساحة العمل اليومي'], ['Reporting period', 'فترة التقرير'], 'summary'),
  users: define('access', ['Users Management', 'إدارة المستخدمين'], ['Sample administrator', 'مسؤول تجريبي'], ['Workspace role', 'دور مساحة العمل']),
  'user-details': define('access', ['User Details', 'تفاصيل المستخدم'], ['Example account profile', 'ملف حساب تجريبي'], ['Account state', 'حالة الحساب'], 'summary'),
  roles: define('access', ['Roles and Permissions', 'الأدوار والصلاحيات'], ['Workspace reviewer', 'مراجع مساحة العمل'], ['Capability scope', 'نطاق الصلاحيات']),
  organizations: define('access', ['Organizations', 'المؤسسات'], ['Example North organization', 'مؤسسة الشمال التجريبية'], ['Membership state', 'حالة العضوية']),
  workspaces: define('access', ['Workspaces', 'مساحات العمل'], ['Editorial workspace', 'مساحة التحرير'], ['Organization', 'المؤسسة']),
  teams: define('access', ['Teams', 'الفرق'], ['Example research team', 'فريق البحث التجريبي'], ['Team members', 'أعضاء الفريق']),
  members: define('access', ['Members', 'الأعضاء'], ['Sample member invitation', 'دعوة عضو تجريبي'], ['Invitation state', 'حالة الدعوة']),
  activity: define('monitoring', ['Activity Logs', 'سجلات النشاط'], ['Sample workspace activity', 'نشاط مساحة عمل تجريبي'], ['Event time', 'وقت الحدث']),
  'security-logs': define('monitoring', ['Security Logs', 'سجلات الأمان'], ['Example sign-in signal', 'إشارة دخول تجريبية'], ['Signal source', 'مصدر الإشارة']),
  audit: define('monitoring', ['Audit Logs', 'سجلات التدقيق'], ['Sample policy review', 'مراجعة سياسة تجريبية'], ['Audit context', 'سياق التدقيق']),
  sessions: define('access', ['Sessions', 'الجلسات'], ['Example desktop session', 'جلسة حاسوب تجريبية'], ['Last activity', 'آخر نشاط']),
  notifications: define('monitoring', ['Notifications', 'الإشعارات'], ['Example release notice', 'إشعار إصدار تجريبي'], ['Delivery state', 'حالة التسليم']),
  integrations: define('monitoring', ['Integrations', 'التكاملات'], ['Example reporting adapter', 'محوّل تقارير تجريبي'], ['Connection state', 'حالة الاتصال']),
  'api-keys': define('monitoring', ['API Keys', 'مفاتيح API'], ['Example key label', 'اسم مفتاح تجريبي'], ['Access scope', 'نطاق الوصول']),
  webhooks: define('monitoring', ['Webhooks', 'Webhooks'], ['Example event subscription', 'اشتراك حدث تجريبي'], ['Delivery status', 'حالة التسليم']),
  billing: define('commerce', ['Billing', 'الفوترة'], ['Example invoice', 'فاتورة تجريبية'], ['Invoice amount', 'مبلغ الفاتورة']),
  subscriptions: define('commerce', ['Subscriptions', 'الاشتراكات'], ['Example enterprise plan', 'خطة مؤسسية تجريبية'], ['Renewal period', 'فترة التجديد']),
  licenses: define('commerce', ['License Management', 'إدارة التراخيص'], ['Example workspace license', 'ترخيص مساحة عمل تجريبي'], ['Seat allocation', 'تخصيص المقاعد']),
  'system-settings': define('operations', ['System Settings', 'إعدادات النظام'], ['Example instance preferences', 'تفضيلات نسخة تجريبية'], ['Configuration state', 'حالة الإعدادات'], 'settings'),
  'security-settings': define('operations', ['Security Settings', 'إعدادات الأمان'], ['Example session policy', 'سياسة جلسات تجريبية'], ['Approval state', 'حالة الاعتماد'], 'settings'),
  languages: define('content', ['Language Management', 'إدارة اللغات'], ['English and Arabic', 'الإنجليزية والعربية'], ['Translation readiness', 'جاهزية الترجمة']),
  files: define('content', ['File Manager', 'مدير الملفات'], ['example-report.txt', 'example-report.txt'], ['File type', 'نوع الملف']),
  reports: define('overview', ['Reports', 'التقارير'], ['Example activity report', 'تقرير نشاط تجريبي'], ['Time range', 'النطاق الزمني']),
  analytics: define('overview', ['Analytics', 'التحليلات'], ['Example usage trend', 'اتجاه استخدام تجريبي'], ['Data freshness', 'حداثة البيانات'], 'summary'),
  support: define('content', ['Support Tickets', 'تذاكر الدعم'], ['Example support case', 'حالة دعم تجريبية'], ['Queue state', 'حالة قائمة الانتظار']),
  content: define('content', ['Content Management', 'إدارة المحتوى'], ['Example landing page', 'صفحة رئيسية تجريبية'], ['Publishing state', 'حالة النشر']),
  deployments: define('operations', ['Deployment Management', 'إدارة النشر'], ['Example frontend deployment', 'عملية نشر واجهة تجريبية'], ['Deployment environment', 'بيئة النشر']),
  updates: define('operations', ['Update Center', 'مركز التحديثات'], ['Example release candidate', 'إصدار تجريبي مرشح'], ['Release channel', 'قناة الإصدار']),
  backups: define('operations', ['Backup Management', 'إدارة النسخ الاحتياطي'], ['Example snapshot', 'لقطة تجريبية'], ['Backup schedule', 'جدول النسخ الاحتياطي']),
  recovery: define('operations', ['Recovery and Rollback', 'الاستعادة والتراجع'], ['Example recovery checkpoint', 'نقطة استعادة تجريبية'], ['Prior version', 'الإصدار السابق']),
  'system-health': define('operations', ['System Health', 'سلامة النظام'], ['Example readiness probe', 'فحص جاهزية تجريبي'], ['Probe source', 'مصدر الفحص'], 'summary'),
  'service-status': define('operations', ['Service Status', 'حالة الخدمات'], ['Example worker', 'عامل تجريبي'], ['Availability', 'التوافر']),
  maintenance: define('operations', ['Maintenance Mode', 'وضع الصيانة'], ['Example outage window', 'نافذة توقف تجريبية'], ['Scheduled window', 'النافذة المجدولة'], 'settings'),
} as const;

export type TemplateId = keyof typeof templateCatalog;
export const localizeTemplate = (value: Text, locale: TemplateLocale) => value[locale === 'ar' ? 1 : 0];
