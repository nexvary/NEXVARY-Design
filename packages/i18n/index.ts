export const locales = ['en', 'ar'] as const;
export type Locale = typeof locales[number];
export type Localized = Readonly<Record<Locale, string>>;

export function localize(en: string, ar: string): Localized {
  return { en, ar };
}

export function asLocale(value: string | null | undefined): Locale {
  const prefix = value?.toLowerCase().split('-')[0];
  return prefix === 'ar' ? 'ar' : 'en';
}

export function direction(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function normalizeSearch(value: unknown, locale: Locale = 'en') {
  return String(value ?? '').normalize('NFKD').toLocaleLowerCase(locale).replace(/[\p{M}\u0640]/gu, '')
    .replace(/[٠-٩۰-۹]/gu, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
    }).trim();
}

export function numberFormat(locale: Locale, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, { numberingSystem: locale === 'ar' ? 'arab' : undefined, ...options });
}

export function dateFormat(locale: Locale, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { numberingSystem: locale === 'ar' ? 'arab' : undefined, ...options });
}

export const validation = {
  required: localize('This field is required.', 'هذا الحقل مطلوب.'),
  email: localize('Enter a valid email address.', 'أدخل عنوان بريد إلكتروني صالحًا.'),
  dateOrder: localize('End date must follow the start date.', 'يجب أن يلي تاريخ النهاية تاريخ البداية.'),
  denied: localize('You do not have access to this action.', 'لا تملك صلاحية هذا الإجراء.'),
} as const;

export function validationMessage(locale: Locale, code: string) {
  return Object.hasOwn(validation, code) ? validation[code as keyof typeof validation][locale] : undefined;
}
