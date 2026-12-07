import { useId } from 'react';
import { artwork, palettes, type ArtworkName } from './artwork';
import { brandMarks, type BrandIconName } from './brands';

const symbols = {
  close: 'm6 6 12 12M18 6 6 18',
  menu: 'M4 6h16M4 12h16M4 18h16',
  'chevron-right': 'm9 5 7 7-7 7',
  'chevron-down': 'm5 9 7 7 7-7',
  'panel-close': 'M3 4h18v16H3Zm6 0v16m7-12-3 4 3 4',
  'panel-open': 'M3 4h18v16H3Zm6 0v16m4-12 3 4-3 4',
  maximize: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5',
  minimize: 'M8 3v5H3m18 0h-5V3m0 18v-5h5M3 16h5v5',
  'external-link': 'M7 17 17 7M7 7h10v10',
  'trend-up': 'm4 17 6-6 4 3 6-8m-5 0h5v5',
  'trend-down': 'm4 7 6 6 4-3 6 8m-5 0h5v-5',
  check: 'm5 12 4 4L19 6',
} as const;

type SymbolName = keyof typeof symbols;
export type IconName = ArtworkName | SymbolName | BrandIconName;
export const artworkIconNames = Object.keys(artwork) as ArtworkName[];
export const symbolIconNames = Object.keys(symbols) as SymbolName[];
export const brandIconNames = Object.keys(brandMarks) as BrandIconName[];
export const iconNames: readonly IconName[] = [...artworkIconNames, ...symbolIconNames, ...brandIconNames];

type IconProps = {
  name: IconName;
  size?: number;
  label?: string;
  className?: string;
  /** Follow document direction for logical controls. Brand and data symbols stay fixed. */
  directional?: boolean;
};

export function Icon({ name, size = 18, label, className, directional = false }: IconProps) {
  const id = useId();
  const shared = { width: size, height: size, focusable: false as const, role: label ? 'img' : undefined,
    'aria-label': label, 'aria-hidden': label ? undefined : true as const, 'data-icon': name,
    className: ['nx-icon', directional && 'nx-icon-directional', className].filter(Boolean).join(' ') };
  if (Object.hasOwn(symbols, name)) {
    return <svg {...shared} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[name as SymbolName]} /></svg>;
  }
  if (Object.hasOwn(brandMarks, name)) {
    const mark = brandMarks[name as BrandIconName];
    return <svg {...shared} xmlns="http://www.w3.org/2000/svg" viewBox={mark.viewBox}>
      <path fill={mark.color} d={mark.path} />
    </svg>;
  }
  if (!Object.hasOwn(artwork, name)) return null;
  const [palette, housing, face, detail] = artwork[name as ArtworkName];
  const [top, middle, shade, sheen, accent, ink] = palettes[palette];
  return <svg {...shared} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <defs>
      <linearGradient id={`${id}-housing`} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor={top} /><stop offset=".46" stopColor={middle} /><stop offset="1" stopColor={shade} />
      </linearGradient>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor={sheen} /><stop offset="1" stopColor={accent} />
      </linearGradient>
    </defs>
    <path data-icon-layer="housing" d={housing} fill={`url(#${id}-housing)`} fillRule="evenodd" stroke={ink} strokeWidth=".65" strokeLinejoin="round" />
    <path data-icon-layer="face" d={face} fill={`url(#${id}-face)`} fillRule="evenodd" stroke={ink} strokeWidth=".45" strokeLinejoin="round" />
    {detail && <path data-icon-layer="detail" d={detail} fill="none" stroke={ink} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>;
}
