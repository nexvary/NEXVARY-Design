import { useState } from 'react';
import { ArrowUpRight, Copy, Facebook, Github, Globe2, Mail, Youtube } from 'lucide-react';
import { NxCard } from '../ui/primitives';
import { nexvaryCompany, type DeveloperLocale, type ProductIdentity } from './company';

const copy = {
  en: {
    website: 'Visit official website', contact: 'Contact NEXVARY', copy: 'Copy email',
    copied: 'Email address copied.', copyError: 'Clipboard unavailable. You can select the email address.',
    product: 'Product', version: 'Product version', design: 'NEXVARY Design version',
    rights: 'Intellectual property', powered: 'Powered by NEXVARY Inc.', links: 'Official links',
  },
  ar: {
    website: 'زر الموقع الرسمي', contact: 'تواصل مع NEXVARY', copy: 'انسخ البريد الإلكتروني',
    copied: 'تم نسخ عنوان البريد الإلكتروني.', copyError: 'الحافظة غير متاحة. يمكنك تحديد عنوان البريد الإلكتروني.',
    product: 'المنتج', version: 'إصدار المنتج', design: 'إصدار NEXVARY Design',
    rights: 'الملكية الفكرية', powered: 'بدعم من NEXVARY Inc.', links: 'الروابط الرسمية',
  },
};

export function DeveloperAbout({ locale, product }: { locale: DeveloperLocale; product: ProductIdentity }) {
  const [status, setStatus] = useState<'idle' | 'success' | 'failed'>('idle');
  const t = copy[locale];
  const company = nexvaryCompany;
  const platformIcons = {
    facebook: <Facebook aria-hidden="true" size={18} />,
    github: <Github aria-hidden="true" size={18} />,
    youtube: <Youtube aria-hidden="true" size={18} />,
    x: <span aria-hidden="true" className="platform-x">𝕏</span>,
  };

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(company.email);
      setStatus('success');
    } catch {
      setStatus('failed');
    }
  }

  return <div className="developer-grid">
    <NxCard className="developer-card">
      {product.approvedLogo && <img className="developer-logo" src={product.approvedLogo.src}
        alt={product.approvedLogo.alt} loading="lazy" decoding="async" />}
      <h2><bdi>{company.name}</bdi></h2>
      <p className="description">{company.description[locale]}</p>
      <div className="developer-actions">
        <a className="primary-button" href={company.website} target="_blank" rel="noopener noreferrer">
          <Globe2 aria-hidden="true" size={16} />{t.website}<ArrowUpRight aria-hidden="true" size={15} />
        </a>
        <a className="icon-button" href={`mailto:${company.email}`}><Mail aria-hidden="true" size={16} />{t.contact}</a>
      </div>
      <div className="developer-actions">
        <bdi>{company.email}</bdi>
        <button type="button" className="icon-button" onClick={() => void copyEmail()}>
          <Copy aria-hidden="true" size={16} />{t.copy}
        </button>
      </div>
      <p className="developer-status" role="status">{status === 'success' ? t.copied : status === 'failed' ? t.copyError : ''}</p>
    </NxCard>
    <NxCard className="developer-card">
      <h2>{t.links}</h2>
      <ul className="developer-links">{company.links.map(({ label, platform, url }) => <li key={platform}>
        <a className="icon-button" href={url} target="_blank" rel="noopener noreferrer">
          {platformIcons[platform]}<bdi>{label}</bdi><ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </li>)}</ul>
      <dl className="developer-details">
        <div><dt>{t.product}</dt><dd><bdi>{product.name}</bdi></dd></div>
        <div><dt>{t.version}</dt><dd><bdi>{product.version}</bdi></dd></div>
        <div><dt>{t.design}</dt><dd><bdi>{product.designVersion}</bdi></dd></div>
        <div><dt>{t.rights}</dt><dd>{product.licenseText}</dd></div>
      </dl>
      <p className="description">{t.powered}</p>
    </NxCard>
  </div>;
}
