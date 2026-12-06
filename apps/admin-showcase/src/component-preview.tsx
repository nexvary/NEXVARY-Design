import { useId, useState } from 'react';
import { ar, enUS } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import '../../../packages/ui/components.css';
import {
  Accordion, Alert, Avatar, Badge, Button, Calendar, Card, Checkbox, CodeViewer, ConfirmAction, CopyButton,
  DatePicker, DateRangePicker, Dialog, Drawer, Dropdown, EmptyState, ErrorState, FileUpload, Input, JSONViewer,
  LoadingState, MultiSelect, OTPInput, PasswordInput, Popover, Progress, Radio, SearchBox, Select, Sheet, Skeleton,
  Slider, Stepper, Switch, Tabs, Textarea, Timeline, Toast, Tooltip, TreeView,
} from '../../../packages/ui';
import { type Locale } from './catalog';

const language = {
  en: {
    fields: 'Fields', overlays: 'Overlays', feedback: 'Feedback', input: 'Sample name', text: 'Notes', select: 'Department',
    design: 'Design', engineering: 'Engineering', roles: 'Available teams', radio: 'Primary team',
    check: 'Mark for review', toggle: 'Show sample data', slider: 'Display level', search: 'Search examples',
    date: 'Single date', range: 'Date range', start: 'Start date', end: 'End date', invalidRange: 'End date must follow the start date.',
    password: 'Sample password', show: 'Show password', hide: 'Hide password', otp: 'Sample code', file: 'Upload text file',
    badFile: 'Choose a text file no larger than 4 KB.', dialog: 'Open dialog', drawer: 'Open drawer', sheet: 'Open sheet',
    title: 'Sample details', preview: 'This interaction uses sample data.', close: 'Close', tooltip: 'Focusable tooltip',
    tooltipContent: 'Additional context', popover: 'Open popover', dropdown: 'Open actions', action: 'Review example',
    accordion: 'Expand details', confirm: 'Confirm sample action', cancel: 'Cancel', proceed: 'Confirm', toast: 'Show notification',
    notice: 'Sample notification', progress: 'Sample progress', ready: 'Ready to review', loading: 'Loading example',
    empty: 'No example data', error: 'Example error', copy: 'Copy example', copied: 'Copied', failed: 'Clipboard unavailable',
    code: 'Code example', json: 'JSON example', invalid: 'Cannot display this value.', tree: 'Sample project tree',
    folders: 'Demo workspace', leaf: 'Example document', step: 'Review', finish: 'Finish', verified: 'Sample event recorded',
  },
  ar: {
    fields: 'الحقول', overlays: 'النوافذ والقوائم', feedback: 'الحالات', input: 'اسم تجريبي', text: 'ملاحظات', select: 'القسم',
    design: 'التصميم', engineering: 'الهندسة', roles: 'الفرق المتاحة', radio: 'الفريق الرئيسي',
    check: 'عيّن للمراجعة', toggle: 'اعرض البيانات التجريبية', slider: 'مستوى العرض', search: 'ابحث في الأمثلة',
    date: 'تاريخ واحد', range: 'نطاق التاريخ', start: 'تاريخ البداية', end: 'تاريخ النهاية', invalidRange: 'يجب أن يلي تاريخ النهاية تاريخ البداية.',
    password: 'كلمة مرور تجريبية', show: 'اعرض كلمة المرور', hide: 'أخفِ كلمة المرور', otp: 'رمز تجريبي', file: 'أرفق ملفًا نصيًا',
    badFile: 'اختر ملفًا نصيًا بحجم لا يتجاوز ٤ كيلوبايت.', dialog: 'افتح النافذة', drawer: 'افتح القائمة الجانبية', sheet: 'افتح اللوحة',
    title: 'تفاصيل تجريبية', preview: 'تستخدم هذه الواجهة بيانات تجريبية.', close: 'إغلاق', tooltip: 'تلميح قابل للتركيز',
    tooltipContent: 'سياق إضافي', popover: 'افتح النافذة المنبثقة', dropdown: 'افتح الإجراءات', action: 'راجع المثال',
    accordion: 'وسّع التفاصيل', confirm: 'أكّد الإجراء التجريبي', cancel: 'إلغاء', proceed: 'تأكيد', toast: 'اعرض إشعارًا',
    notice: 'إشعار تجريبي', progress: 'تقدم تجريبي', ready: 'جاهز للمراجعة', loading: 'جارٍ تحميل المثال',
    empty: 'لا توجد بيانات تجريبية', error: 'خطأ تجريبي', copy: 'انسخ المثال', copied: 'تم النسخ', failed: 'الحافظة غير متاحة',
    code: 'مثال برمجي', json: 'مثال JSON', invalid: 'يتعذر عرض هذه القيمة.', tree: 'شجرة مشروع تجريبي',
    folders: 'مساحة عمل تجريبية', leaf: 'مستند تجريبي', step: 'مراجعة', finish: 'إنهاء', verified: 'تم تسجيل حدث تجريبي',
  },
} as const;

export function ComponentPreview({ locale }: { locale: Locale }) {
  const t = language[locale];
  const id = useId();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const options = [{ value: 'design', label: t.design }, { value: 'engineering', label: t.engineering }];
  const [teams, setTeams] = useState<string[]>(['design']);
  const [team, setTeam] = useState('design');
  const [range, setRange] = useState({ start: '', end: '' });
  const [date, setDate] = useState<Date>();
  const [toast, setToast] = useState(false);
  const [files, setFiles] = useState<readonly File[]>([]);
  const [event, setEvent] = useState('');
  const popup = { title: t.title, description: t.preview, close: t.close, children: <Input label={t.input} /> };

  return <Tabs label={locale === 'ar' ? 'أمثلة المكونات' : 'Component examples'} dir={dir} sections={[
    { id: 'fields', label: t.fields, content: <div className="nx-demo-grid">
      <Card className="nx-demo-card">
        <Input label={t.input} />
        <Textarea label={t.text} />
        <SearchBox label={t.search} />
        <Select label={t.select} options={options} />
        <div className="nx-action-row"><Button variant="primary" onClick={() => setEvent(t.verified)}>{t.proceed}</Button>
          <Button loading loadingLabel={t.loading}>{t.proceed}</Button><span role="status">{event}</span></div>
      </Card>
      <Card className="nx-demo-card">
        <MultiSelect label={t.roles} options={options} values={teams} onChange={setTeams} />
        <Radio legend={t.radio} name={id} options={options} value={team} onChange={setTeam} />
        <Checkbox label={t.check} />
        <Switch label={t.toggle} defaultChecked />
        <Slider label={t.slider} min={0} max={100} defaultValue={40} />
      </Card>
      <Card className="nx-demo-card">
        <DatePicker label={t.date} />
        <DateRangePicker legend={t.range} startLabel={t.start} endLabel={t.end}
          value={range} onChange={setRange} rangeError={t.invalidRange} />
        <Calendar mode="single" dir={dir} locale={locale === 'ar' ? ar : enUS} selected={date} onSelect={setDate} />
      </Card>
      <Card className="nx-demo-card">
        <PasswordInput label={t.password} showLabel={t.show} hideLabel={t.hide} defaultValue="example-only" />
        <OTPInput label={t.otp} />
        <FileUpload label={t.file} acceptedTypes={['text/plain', '.txt']} maximumBytes={4096} invalidFile={t.badFile} onFiles={setFiles} />
        <output>{files.map((file) => file.name).join(', ')}</output>
      </Card>
    </div> },
    { id: 'overlays', label: t.overlays, content: <Card className="nx-demo-card">
      <div className="nx-action-row">
        <Dialog {...popup} trigger={t.dialog} />
        <Drawer {...popup} trigger={t.drawer} />
        <Sheet {...popup} trigger={t.sheet} />
        <Tooltip content={t.tooltipContent}><Button>{t.tooltip}</Button></Tooltip>
        <Popover trigger={t.popover} label={t.title}><p>{t.preview}</p></Popover>
        <Dropdown trigger={t.dropdown} dir={dir} items={[{ id: 'review', label: t.action, onSelect: () => setEvent(t.verified) }]} />
        <ConfirmAction trigger={t.confirm} title={t.confirm} description={t.preview} confirm={t.proceed}
          cancel={t.cancel} onConfirm={() => setEvent(t.verified)} />
        <Button onClick={() => setToast(true)}>{t.toast}</Button>
        <span role="status">{event}</span>
      </div>
      <Accordion dir={dir} sections={[{ id: 'details', label: t.accordion, content: <p>{t.preview}</p> }]} />
      <Toast open={toast} onOpenChange={setToast} title={t.notice} description={t.preview} close={t.close} label={t.notice} />
    </Card> },
    { id: 'feedback', label: t.feedback, content: <div className="nx-demo-grid">
      <Card className="nx-demo-card">
        <Avatar name={t.folders} initials={locale === 'ar' ? 'م' : 'NX'} />
        <Badge tone="good">{t.ready}</Badge>
        <Progress label={t.progress} value={45} />
        <Skeleton />
        <Alert title={t.notice} />
        <EmptyState title={t.empty} />
        <LoadingState label={t.loading} />
        <ErrorState message={t.error} />
      </Card>
      <Card className="nx-demo-card">
        <Stepper active="review" steps={[{ id: 'review', label: t.step }, { id: 'finish', label: t.finish }]} />
        <Timeline events={[{ id: 'example', title: t.verified, dateTime: '2026-01-01', dateLabel: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date('2026-01-01')) }]} />
        <TreeView label={t.tree} nodes={[{ id: 'root', label: t.folders, children: [{ id: 'child', label: t.leaf }] }]} />
        <CodeViewer label={t.code} code={'<button type="button">Example</button>'} />
        <JSONViewer label={t.json} invalid={t.invalid} value={{ demo: true, mode: 'preview' }} />
        <CopyButton value="example" copy={t.copy} success={t.copied} failure={t.failed} />
      </Card>
    </div> },
  ]} />;
}
