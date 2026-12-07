export const nexvaryCompany = {
  name: 'NEXVARY Inc.',
  website: 'https://nexvary.com/',
  email: 'info@nexvary.com',
  seal: { path: 'brand/nexvary-corporate-seal.webp', alt: { en: 'NEXVARY corporate seal', ar: 'ختم شركة NEXVARY' } },
  links: [
    { platform: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/share/14p9krEn5ij/' },
    { platform: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@NexvaryInc' },
    { platform: 'x', label: 'X', url: 'https://x.com/Nexvary' },
    { platform: 'github', label: 'GitHub', url: 'https://github.com/nexvary' },
  ],
  description: {
    en: 'NEXVARY Inc. develops software products and shared tools for enterprise administration, research and digital operations.',
    ar: 'تطوّر شركة NEXVARY Inc. منتجات برمجية وأدوات مشتركة لإدارة المؤسسات والبحوث والعمليات الرقمية.',
  },
} as const;

export type DeveloperLocale = keyof typeof nexvaryCompany.description;

export type ProductIdentity = {
  name: string;
  version: string;
  designVersion: string;
  licenseText: string;
  approvedLogo?: { src: string; alt: string };
};

export const developerLabel = { en: 'About the Developer', ar: 'عن المطور' } as const;
