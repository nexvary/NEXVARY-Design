import type { AdminIconName } from '../../../packages/icons/admin-icon';
import { developerLabel } from '../../../packages/identity/company';
import type { Tone } from '../../../packages/ui/primitives';

import { localize as l, type Localized } from '../../../packages/i18n/index';

export { l };
export type { Locale, Localized } from '../../../packages/i18n/index';

export const groups = {
  operations: l('Operations', 'العمليات'),
  access: l('Identity & access', 'الهوية والوصول'),
  publishing: l('Publishing', 'النشر'),
  platform: l('Platform', 'المنصة'),
  authentication: l('Authentication previews', 'معاينات المصادقة'),
  help: l('Help', 'المساعدة'),
};

type Row = {
  name: Localized;
  detail: Localized;
  status: Localized;
  tone: Tone;
};

function row(name: Localized, detail: Localized, status: Localized, tone: Tone): Row {
  return { name, detail, status, tone };
}

export type Page = {
  group: keyof typeof groups;
  title: Localized;
  description: Localized;
  rows: readonly Row[];
};

const active = l('Active', 'نشط');
const ready = l('Ready', 'جاهز');
const review = l('Needs review', 'يتطلب مراجعة');
const recorded = l('Recorded', 'مسجّل');

export const pages = {
  overview: {
    group: 'operations', title: l('Overview', 'نظرة عامة'),
    description: l('Review operational activity and identity controls across your workspace.', 'راجع نشاط التشغيل وضوابط الهوية في مساحة عملك.'),
    rows: [],
  },
  command: {
    group: 'operations', title: l('Security command', 'مركز قيادة الأمان'),
    description: l('Review example signals and their reporting sources.', 'راجع الإشارات التجريبية ومصادر الإبلاغ عنها.'),
    rows: [
      row(l('Unusual sign-in', 'تسجيل دخول غير معتاد'), l('Simulated identity monitor', 'مراقب هوية محاكى'), review, 'attention'),
      row(l('Recovery method reviewed', 'تمت مراجعة وسيلة الاسترداد'), l('Simulated account monitor', 'مراقب حساب محاكى'), recorded, 'good'),
      row(l('Signal source unavailable', 'مصدر إشارة غير متاح'), l('Simulated status monitor', 'مراقب حالة محاكى'), l('Unavailable', 'غير متاح'), 'critical'),
    ],
  },
  audit: {
    group: 'operations', title: l('Audit log', 'سجل التدقيق'),
    description: l('Review sample events and their context.', 'راجع الأحداث التجريبية وسياقها.'),
    rows: [
      row(l('Workspace policy updated', 'تم تحديث سياسة مساحة العمل'), l('Example operator · 10:42 UTC', 'مشغّل تجريبي · ١٠:٤٢ UTC'), recorded, 'good'),
      row(l('Sign-in method registered', 'تم تسجيل وسيلة دخول'), l('Example reviewer · 09:18 UTC', 'مراجع تجريبي · ٠٩:١٨ UTC'), recorded, 'good'),
      row(l('Release reviewed', 'تمت مراجعة الإصدار'), l('Example owner · 08:06 UTC', 'مالك تجريبي · ٠٨:٠٦ UTC'), recorded, 'neutral'),
    ],
  },
  users: {
    group: 'access', title: l('Users & roles', 'المستخدمون والأدوار'),
    description: l('Inspect sample accounts and workspace roles.', 'افحص الحسابات التجريبية وأدوار مساحة العمل.'),
    rows: [
      row(l('Demo owner', 'مالك تجريبي'), l('Owner · owner@example.invalid', 'مالك · owner@example.invalid'), active, 'good'),
      row(l('Demo reviewer', 'مراجع تجريبي'), l('Reviewer · reviewer@example.invalid', 'مراجع · reviewer@example.invalid'), active, 'good'),
      row(l('Demo contributor', 'مساهم تجريبي'), l('Editor · editor@example.invalid', 'محرر · editor@example.invalid'), review, 'attention'),
    ],
  },
  identity: {
    group: 'access', title: l('Identity security', 'أمان الهوية'),
    description: l('Inspect sample account protections and enrollment states.', 'افحص وسائل حماية الحساب وحالات التسجيل التجريبية.'),
    rows: [
      row(l('Multi-factor authentication', 'المصادقة متعددة العوامل'), l('Authenticator app', 'تطبيق مصادقة'), active, 'good'),
      row(l('Passkey', 'مفتاح مرور'), l('Example device credential', 'بيانات اعتماد لجهاز تجريبي'), ready, 'good'),
      row(l('Recovery methods', 'وسائل الاسترداد'), l('Example recovery inventory', 'سجل استرداد تجريبي'), review, 'attention'),
    ],
  },
  sessions: {
    group: 'access', title: l('Sessions', 'الجلسات'),
    description: l('Inspect synthetic device and session activity.', 'افحص نشاط الأجهزة والجلسات الاصطناعي.'),
    rows: [
      row(l('Demo desktop', 'حاسوب تجريبي'), l('Example browser · 10:42 UTC', 'متصفح تجريبي · ١٠:٤٢ UTC'), active, 'good'),
      row(l('Demo mobile', 'هاتف تجريبي'), l('Example browser · 08:00 UTC', 'متصفح تجريبي · ٠٨:٠٠ UTC'), l('Expired', 'منتهية'), 'neutral'),
    ],
  },
  content: {
    group: 'publishing', title: l('Content', 'المحتوى'),
    description: l('Browse localized editorial records for a sample workspace.', 'تصفح السجلات التحريرية المترجمة لمساحة عمل تجريبية.'),
    rows: [
      row(l('Workspace welcome', 'الترحيب بمساحة العمل'), l('English · Landing page', 'الإنجليزية · الصفحة الرئيسية'), l('Published', 'منشور'), 'good'),
      row(l('Release announcement', 'إعلان الإصدار'), l('Arabic · News', 'العربية · الأخبار'), l('Draft', 'مسودة'), 'neutral'),
    ],
  },
  languages: {
    group: 'publishing', title: l('Languages', 'اللغات'),
    description: l('Review how locale and reading direction are presented.', 'راجع طريقة عرض اللغة واتجاه القراءة.'),
    rows: [
      row(l('English', 'الإنجليزية'), l('Left to right', 'من اليسار إلى اليمين'), active, 'good'),
      row(l('Arabic', 'العربية'), l('Right to left', 'من اليمين إلى اليسار'), active, 'good'),
    ],
  },
  redirects: {
    group: 'publishing', title: l('Redirects', 'إعادة التوجيه'),
    description: l('Inspect example mappings without editing live traffic.', 'افحص تعيينات تجريبية لإعادة التوجيه.'),
    rows: [
      row(l('Documentation shortcut', 'اختصار التوثيق'), l('/sample-help → /sample-docs', '/sample-help → /sample-docs'), active, 'good'),
      row(l('Previous release link', 'رابط الإصدار السابق'), l('/sample-v1 → /sample-archive', '/sample-v1 → /sample-archive'), review, 'attention'),
    ],
  },
  work: {
    group: 'publishing', title: l('Product catalog', 'كتالوج المنتجات'),
    description: l('Browse sample listings and release visibility.', 'تصفح قوائم المنتجات التجريبية وظهور إصداراتها.'),
    rows: [
      row(l('Demo workspace', 'مساحة عمل تجريبية'), l('Sample metadata', 'بيانات وصفية تجريبية'), active, 'good'),
      row(l('Demo research portal', 'بوابة بحث تجريبية'), l('Sample listing', 'قائمة تجريبية'), review, 'attention'),
    ],
  },
  support: {
    group: 'operations', title: l('Contact requests', 'طلبات التواصل'),
    description: l('Browse synthetic contact queue states.', 'تصفح حالات قائمة طلبات التواصل الاصطناعية.'),
    rows: [
      row(l('Demo request', 'طلب تجريبي'), l('Example queue · No personal information', 'قائمة تجريبية · بلا بيانات شخصية'), review, 'attention'),
    ],
  },
  scanning: {
    group: 'platform', title: l('Service settings', 'إعدادات الخدمة'),
    description: l('Review example service preferences.', 'راجع تفضيلات الخدمة التجريبية.'),
    rows: [
      row(l('Sample service profile', 'ملف خدمة تجريبي'), l('Example configuration state', 'حالة إعداد تجريبية'), ready, 'good'),
    ],
  },
  deployments: {
    group: 'platform', title: l('Deployments', 'عمليات النشر'),
    description: l('Inspect the status of sample deployment records.', 'راجع حالة سجلات النشر التجريبية.'),
    rows: [
      row(l('Demo frontend', 'واجهة تجريبية'), l('Example staging environment', 'بيئة اختبار تجريبية'), ready, 'good'),
      row(l('Demo worker', 'عامل تجريبي'), l('Example deployment review', 'مراجعة نشر تجريبية'), review, 'attention'),
    ],
  },
  updates: {
    group: 'platform', title: l('Updates', 'التحديثات'),
    description: l('Review simulated version, release and verification metadata.', 'راجع بيانات الإصدار والنشر والتحقق المحاكية.'),
    rows: [
      row(l('Installed version', 'الإصدار المثبّت'), l('Example stable release · 1.0.0', 'إصدار مستقر تجريبي · 1.0.0'), ready, 'good'),
      row(l('Available version', 'الإصدار المتاح'), l('Example release · 1.1.0', 'إصدار تجريبي · 1.1.0'), review, 'attention'),
      row(l('Verification', 'التحقق'), l('Example package metadata', 'بيانات حزمة تجريبية'), l('Pending', 'قيد الانتظار'), 'neutral'),
    ],
  },
  rollback: {
    group: 'platform', title: l('Recovery & rollback', 'الاستعادة والتراجع'),
    description: l('Inspect sample recovery points and restoration states.', 'افحص نقاط الاستعادة وحالات التراجع التجريبية.'),
    rows: [
      row(l('Example recovery point', 'نقطة استعادة تجريبية'), l('Example prior version · 0.9.0', 'إصدار سابق تجريبي · 0.9.0'), ready, 'good'),
      row(l('Health review', 'مراجعة الحالة'), l('Example recovery validation', 'تحقق استعادة تجريبي'), review, 'attention'),
    ],
  },
  settings: {
    group: 'platform', title: l('Settings', 'الإعدادات'),
    description: l('Review workspace preferences for the showcase.', 'راجع تفضيلات مساحة عمل المعرض.'),
    rows: [
      row(l('Workspace identity', 'هوية مساحة العمل'), l('NEXVARY Design showcase', 'معرض NEXVARY Design'), active, 'good'),
      row(l('Display language', 'لغة العرض'), l('Use the language control in the header.', 'استخدم أداة اختيار اللغة في الشريط العلوي.'), ready, 'neutral'),
    ],
  },
  login: {
    group: 'authentication', title: l('Sign-in preview', 'معاينة تسجيل الدخول'),
    description: l('Preview the sign-in layout using a fictional account.', 'عاين تخطيط تسجيل الدخول باستخدام حساب وهمي.'),
    rows: [],
  },
  password: {
    group: 'authentication', title: l('Password confirmation', 'تأكيد كلمة المرور'),
    description: l('Preview the confirmation step before account changes.', 'عاين خطوة التأكيد قبل إجراء تغييرات على الحساب.'),
    rows: [],
  },
  mfa: {
    group: 'authentication', title: l('MFA challenge', 'التحقق متعدد العوامل'),
    description: l('Preview the verification step with a fictional code.', 'عاين خطوة التحقق باستخدام رمز وهمي.'),
    rows: [],
  },
  passkeys: {
    group: 'authentication', title: l('Passkey preview', 'معاينة مفتاح المرور'),
    description: l('Preview a passkey prompt for the sample workspace.', 'عاين مطالبة مفتاح المرور لمساحة العمل التجريبية.'),
    rows: [],
  },
  'update-preview': {
    group: 'platform', title: l('Update center preview', 'معاينة مركز التحديثات'),
    description: l('Review channels, package verification and recovery progress.', 'راجع القنوات والتحقق من الحزم وتقدم الاستعادة.'),
    rows: [],
  },
  documentation: {
    group: 'help', title: l('Design system documentation', 'توثيق نظام التصميم'),
    description: l('Find component examples, design tokens, icons and integration instructions.', 'اعثر على أمثلة المكونات ورموز التصميم والأيقونات وتعليمات التكامل.'),
    rows: [],
  },
  templates: {
    group: 'help', title: l('Administrative templates', 'القوالب الإدارية'),
    description: l('Preview administrative pages with a replaceable example service.', 'عاين الصفحات الإدارية مع خدمة تجريبية قابلة للاستبدال.'),
    rows: [],
  },
  'identity-preview': {
    group: 'authentication', title: l('Account workflow preview', 'معاينة مسارات الحساب'),
    description: l('Try identity templates with an isolated sample adapter.', 'جرّب قوالب الهوية بمحوّل تجريبي معزول.'),
    rows: [],
  },
  charts: {
    group: 'help', title: l('Chart preview', 'معاينة الرسوم'),
    description: l('Explore accessible charts, comparison values and data states.', 'استعرض الرسوم وقيم المقارنة وحالات البيانات.'),
    rows: [],
  },
  tables: {
    group: 'help', title: l('Data table preview', 'معاينة جداول البيانات'),
    description: l('Sort, filter, inspect and export authorized sample records.', 'رتّب السجلات التجريبية وصفِّها وافحصها وصدّرها حسب الصلاحية.'),
    rows: [],
  },
  components: {
    group: 'help', title: l('Component preview', 'معاينة المكونات'),
    description: l('Try the shared form, overlay and status components.', 'جرّب مكونات النماذج والنوافذ والحالات المشتركة.'),
    rows: [],
  },
  diagnostics: {
    group: 'operations', title: l('Security Terminal & Diagnostics', 'أوامر الطرفية الأمنية'),
    description: l('Inspect supported defensive checks and approved local diagnostics.', 'راجع الفحوص الدفاعية المدعومة والتشخيصات المحلية المعتمدة.'),
    rows: [],
  },
  developer: {
    group: 'help', title: developerLabel,
    description: l('Company information and product details.', 'معلومات الشركة وتفاصيل المنتج.'),
    rows: [],
  },
} satisfies Record<AdminIconName, Page>;

export const pageIds = Object.keys(pages) as AdminIconName[];
