import type { CustomerArchetypeId } from '../sim/types';
import { SHOWCASE_ART } from './showcaseAssets';

interface CustBustStyle {
  bg1: string;
  bg2: string;
  skin: string;
  hair: string;
  coat: string;
  shirt: string;
  accent: string;
  glasses?: boolean;
  hat?: 'updo' | 'sunhat' | 'beret' | 'cap' | 'none';
  hairStyle?: 'short' | 'bob' | 'long' | 'bun';
}

const ARCH_STYLES: Record<Exclude<CustomerArchetypeId, 'FOOD_CRITIC_VIP'>, CustBustStyle> = {
  STUDENT: {
    bg1: '#3a4b63',
    bg2: '#1f2836',
    skin: '#f6d2b6',
    hair: '#3b2820',
    coat: '#3f6ea8',
    shirt: '#faf6ee',
    accent: '#e8a842',
    hat: 'cap',
    hairStyle: 'short',
  },
  OFFICE_WORKER: {
    bg1: '#3e3531',
    bg2: '#221c19',
    skin: '#f0c49e',
    hair: '#24201f',
    coat: '#3a4254',
    shirt: '#faf6ee',
    accent: '#b8323a',
    glasses: true,
    hairStyle: 'short',
  },
  COUPLE: {
    bg1: '#593346',
    bg2: '#2b1822',
    skin: '#fadbc2',
    hair: '#e5b84f',
    coat: '#cf6494',
    shirt: '#fff5e6',
    accent: '#f5dda4',
    hat: 'updo',
    hairStyle: 'long',
  },
  FAMILY: {
    bg1: '#4d3a2c',
    bg2: '#261b14',
    skin: '#f3c9a6',
    hair: '#5c3926',
    coat: '#c97b3b',
    shirt: '#fff8ec',
    accent: '#68b882',
    hairStyle: 'bob',
  },
  SENIOR: {
    bg1: '#473c36',
    bg2: '#241e1b',
    skin: '#edd0b8',
    hair: '#c9c4bc',
    coat: '#7a5478',
    shirt: '#f5e8d6',
    accent: '#d4a64a',
    glasses: true,
    hairStyle: 'bun',
  },
  TOURIST_GROUP: {
    bg1: '#2f4e52',
    bg2: '#1a2c2e',
    skin: '#e8b68e',
    hair: '#4d3624',
    coat: '#38967f',
    shirt: '#fae5a8',
    accent: '#d9483b',
    hat: 'sunhat',
    hairStyle: 'short',
  },
  WEALTHY_DINER: {
    bg1: '#4a232d',
    bg2: '#211015',
    skin: '#f5d0b4',
    hair: '#4a3a30',
    coat: '#7a1f33',
    shirt: '#fff7e8',
    accent: '#f5d56b',
    hat: 'beret',
    hairStyle: 'short',
  },
};

function makeCustomerSvg(st: CustBustStyle): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <defs>
      <radialGradient id="bg" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stop-color="${st.bg1}"/>
        <stop offset="100%" stop-color="${st.bg2}"/>
      </radialGradient>
    </defs>
    <rect width="96" height="96" fill="url(#bg)"/>
    <circle cx="18" cy="20" r="10" fill="#ffb863" opacity="0.12"/>
    <circle cx="80" cy="26" r="8" fill="#ffb863" opacity="0.10"/>
    <!-- Shoulders & Coat -->
    <path d="M14 96 C16 70 30 64 48 64 C66 64 80 70 82 96 Z" fill="${st.coat}" stroke="#241410" stroke-width="2.5"/>
    <path d="M38 64 L48 80 L58 64 Z" fill="${st.shirt}"/>
    <path d="M45 70 L51 70 L49 85 L47 85 Z" fill="${st.accent}"/>
    <!-- Neck -->
    <rect x="42" y="54" width="12" height="14" rx="4" fill="${st.skin}"/>
    <!-- Back hair -->
    ${st.hairStyle === 'long' || st.hairStyle === 'bob' ? `<path d="M26 36 C24 58 28 72 34 74 L62 74 C68 72 72 58 70 36 Z" fill="${st.hair}" stroke="#241410" stroke-width="2"/>` : ''}
    ${st.hairStyle === 'bun' ? `<circle cx="48" cy="18" r="11" fill="${st.hair}" stroke="#241410" stroke-width="2"/>` : ''}
    <!-- Head -->
    <ellipse cx="48" cy="40" rx="18" ry="20" fill="${st.skin}" stroke="#241410" stroke-width="2.2"/>
    <!-- Hair top -->
    <path d="M29 37 C29 21 38 16 48 16 C58 16 67 21 67 37 C63 29 57 26 48 26 C39 26 33 29 29 37 Z" fill="${st.hair}" stroke="#241410" stroke-width="2"/>
    ${st.hat === 'updo' ? `<ellipse cx="48" cy="15" rx="13" ry="9" fill="${st.hair}" stroke="#241410" stroke-width="2"/>` : ''}
    ${st.hat === 'sunhat' ? `<ellipse cx="48" cy="24" rx="28" ry="6" fill="#e8c97e" stroke="#241410" stroke-width="2"/><path d="M33 23 C35 12 61 12 63 23 Z" fill="#e8c97e" stroke="#241410" stroke-width="2"/><rect x="34" y="20" width="28" height="3" fill="${st.accent}"/>` : ''}
    ${st.hat === 'beret' ? `<ellipse cx="48" cy="18" rx="21" ry="8" fill="${st.coat}" stroke="#241410" stroke-width="2"/>` : ''}
    ${st.hat === 'cap' ? `<path d="M30 26 C32 14 64 14 66 26 Z" fill="${st.coat}" stroke="#241410" stroke-width="2"/><rect x="28" y="24" width="32" height="4" rx="2" fill="${st.accent}"/>` : ''}
    <!-- Eyes & Smile -->
    <circle cx="41" cy="41" r="2.5" fill="#241410"/>
    <circle cx="55" cy="41" r="2.5" fill="#241410"/>
    <circle cx="40.3" cy="40.2" r="0.8" fill="#ffffff"/>
    <circle cx="54.3" cy="40.2" r="0.8" fill="#ffffff"/>
    <ellipse cx="37" cy="46" rx="3" ry="1.5" fill="#e07070" opacity="0.35"/>
    <ellipse cx="59" cy="46" rx="3" ry="1.5" fill="#e07070" opacity="0.35"/>
    <path d="M43 49 Q48 53 53 49" fill="none" stroke="#6e3a2c" stroke-width="2" stroke-linecap="round"/>
    ${st.glasses ? `<circle cx="41" cy="41" r="5.5" fill="none" stroke="#2a2220" stroke-width="1.8"/><circle cx="55" cy="41" r="5.5" fill="none" stroke="#2a2220" stroke-width="1.8"/><line x1="46.5" y1="41" x2="49.5" y2="41" stroke="#2a2220" stroke-width="1.8"/>` : ''}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CACHE: Partial<Record<CustomerArchetypeId, string>> = {};

export function getCustomerPortrait(archetypeId: CustomerArchetypeId): string {
  if (archetypeId === 'FOOD_CRITIC_VIP') return SHOWCASE_ART['critic-vip'];
  if (!CACHE[archetypeId]) {
    CACHE[archetypeId] = makeCustomerSvg(ARCH_STYLES[archetypeId]);
  }
  return CACHE[archetypeId]!;
}
