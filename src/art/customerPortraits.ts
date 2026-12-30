import type { CustomerArchetypeId, NationalityCode } from '../sim/types';
import { SHOWCASE_ART } from './showcaseAssets';

interface PortraitSpec {
  bg1: string;
  bg2: string;
  skin: string;
  hair: string;
  coat: string;
  shirt: string;
  accent: string;
  collar?: 'western' | 'kimono' | 'mandarin' | 'tweed' | 'casual';
  glasses?: 'round' | 'square' | 'none';
  hat?: 'updo' | 'sunhat' | 'beret' | 'cap' | 'bowler' | 'hachimaki' | 'kanzashi' | 'none';
  hairStyle?: 'short' | 'bob' | 'long' | 'bun' | 'curly' | 'parted';
  beard?: 'mustache' | 'goatee' | 'none';
  flagText?: string;
}

// 25 Distinct Cultural Portraits across 美國(US), 英國(UK), 日本(JP), 中國(CN), 香港(HK)!
const NATION_PORTRAITS: Record<string, PortraitSpec> = {
  // 🇺🇸 美國 US (5 distinct faces)
  US_0: { bg1: '#354c73', bg2: '#1a263b', skin: '#f5cfb2', hair: '#d8a648', coat: '#2d5794', shirt: '#ffffff', accent: '#d9483b', collar: 'casual', hat: 'cap', hairStyle: 'short' },
  US_1: { bg1: '#573645', bg2: '#291720', skin: '#8d583c', hair: '#1d1817', coat: '#c94c5b', shirt: '#fff4e6', accent: '#f5d378', collar: 'western', hairStyle: 'curly' },
  US_2: { bg1: '#3b4f4a', bg2: '#1d2926', skin: '#e6b28a', hair: '#4a3122', coat: '#543b2c', shirt: '#f0e2c8', accent: '#3e8c72', collar: 'western', beard: 'goatee', hairStyle: 'parted' },
  US_3: { bg1: '#4d3a63', bg2: '#241a30', skin: '#fad8be', hair: '#b84f2e', coat: '#3c6e8c', shirt: '#fff9f0', accent: '#f5c452', collar: 'casual', glasses: 'round', hairStyle: 'long' },
  US_4: { bg1: '#543e2d', bg2: '#291d14', skin: '#b57b52', hair: '#211c1a', coat: '#383f54', shirt: '#faf6ee', accent: '#e09a38', collar: 'western', glasses: 'square', hairStyle: 'short' },

  // 🇬🇧 英國 UK (5 distinct faces)
  UK_0: { bg1: '#3c4a3e', bg2: '#1b241d', skin: '#fae0cb', hair: '#6b472b', coat: '#4c5942', shirt: '#f7f2e8', accent: '#9e262e', collar: 'tweed', hat: 'bowler', beard: 'mustache', hairStyle: 'short' },
  UK_1: { bg1: '#4f3548', bg2: '#261722', skin: '#fde5d2', hair: '#c98842', coat: '#7d2842', shirt: '#fff8ee', accent: '#f2d072', collar: 'tweed', hat: 'beret', hairStyle: 'bob' },
  UK_2: { bg1: '#2e3f5c', bg2: '#151e2e', skin: '#f5d2b8', hair: '#c9c4bc', coat: '#2b3a59', shirt: '#ffffff', accent: '#c93838', collar: 'tweed', glasses: 'round', beard: 'mustache', hairStyle: 'parted' },
  UK_3: { bg1: '#4a4332', bg2: '#242016', skin: '#f7dac3', hair: '#8c3b28', coat: '#63533d', shirt: '#faf3e4', accent: '#36755d', collar: 'tweed', hairStyle: 'long' },
  UK_4: { bg1: '#354354', bg2: '#19212b', skin: '#c48d68', hair: '#1e1a18', coat: '#3c485e', shirt: '#f5f2eb', accent: '#d4a64a', collar: 'tweed', glasses: 'square', hairStyle: 'short' },

  // 🇯🇵 日本 JP (5 distinct faces)
  JP_0: { bg1: '#59333d', bg2: '#29151b', skin: '#fae1cc', hair: '#1c181a', coat: '#b83d58', shirt: '#fff5e8', accent: '#f5c452', collar: 'kimono', hat: 'kanzashi', hairStyle: 'bun' },
  JP_1: { bg1: '#2f455c', bg2: '#16222e', skin: '#f2cba8', hair: '#1f1d21', coat: '#2a3b52', shirt: '#ffffff', accent: '#d9483b', collar: 'kimono', hat: 'hachimaki', hairStyle: 'short' },
  JP_2: { bg1: '#3b4a42', bg2: '#1c2420', skin: '#f5d5ba', hair: '#262124', coat: '#39414f', shirt: '#f7f7f7', accent: '#3d6ea8', collar: 'western', glasses: 'square', hairStyle: 'parted' },
  JP_3: { bg1: '#574238', bg2: '#291e19', skin: '#fae0c8', hair: '#4a3226', coat: '#4f7d68', shirt: '#fff7eb', accent: '#e895a8', collar: 'casual', hairStyle: 'bob' },
  JP_4: { bg1: '#42364d', bg2: '#1e1824', skin: '#efd0b6', hair: '#b8b4b0', coat: '#48544c', shirt: '#f2ece1', accent: '#c99b42', collar: 'kimono', glasses: 'round', beard: 'mustache', hairStyle: 'short' },

  // 🇨🇳 中國 CN (5 distinct faces)
  CN_0: { bg1: '#5c2c2c', bg2: '#2b1212', skin: '#f7d7bc', hair: '#1a1718', coat: '#a62632', shirt: '#fcebd2', accent: '#f2c85b', collar: 'mandarin', hairStyle: 'long' },
  CN_1: { bg1: '#2f4742', bg2: '#162421', skin: '#edc39f', hair: '#1f1c1b', coat: '#294c46', shirt: '#f5ebd8', accent: '#d4a64a', collar: 'mandarin', glasses: 'round', hairStyle: 'short' },
  CN_2: { bg1: '#4d3a2e', bg2: '#241a14', skin: '#f2cca8', hair: '#2e2420', coat: '#634332', shirt: '#faf5eb', accent: '#c9493b', collar: 'mandarin', beard: 'goatee', hairStyle: 'parted' },
  CN_3: { bg1: '#3a4661', bg2: '#1b2230', skin: '#fadcc4', hair: '#261e1c', coat: '#3c6e94', shirt: '#ffffff', accent: '#f5b864', collar: 'casual', hairStyle: 'bun' },
  CN_4: { bg1: '#523b4e', bg2: '#261a24', skin: '#f3cfa8', hair: '#3d2a22', coat: '#78486b', shirt: '#fff6ea', accent: '#f2d072', collar: 'mandarin', glasses: 'square', hairStyle: 'bob' },

  // 🇭🇰 香港 HK (5 distinct faces)
  HK_0: { bg1: '#2e4c59', bg2: '#14242b', skin: '#f2cba9', hair: '#1e1b1d', coat: '#2f5878', shirt: '#ffffff', accent: '#e8a23a', collar: 'western', glasses: 'square', hairStyle: 'parted' },
  HK_1: { bg1: '#59364a', bg2: '#291722', skin: '#f9dac0', hair: '#3d2720', coat: '#b84266', shirt: '#fff6ec', accent: '#f5d378', collar: 'casual', hat: 'beret', hairStyle: 'bob' },
  HK_2: { bg1: '#4a4130', bg2: '#241f16', skin: '#e8bd96', hair: '#24201f', coat: '#526146', shirt: '#f5f0e4', accent: '#d95448', collar: 'casual', hat: 'cap', hairStyle: 'short' },
  HK_3: { bg1: '#383d59', bg2: '#191b29', skin: '#f5d3b8', hair: '#2a201d', coat: '#3a3f5c', shirt: '#fffaf0', accent: '#5eb8a8', collar: 'western', glasses: 'round', hairStyle: 'long' },
  HK_4: { bg1: '#52342c', bg2: '#261612', skin: '#ecc4a0', hair: '#9e9a94', coat: '#73352c', shirt: '#f7eedc', accent: '#e5b852', collar: 'mandarin', glasses: 'round', hairStyle: 'short' },
};

const ARCH_DEFAULT_PORTRAIT: Record<Exclude<CustomerArchetypeId, 'FOOD_CRITIC_VIP'>, string> = {
  STUDENT: 'HK_2',
  OFFICE_WORKER: 'HK_0',
  COUPLE: 'JP_3',
  FAMILY: 'CN_3',
  SENIOR: 'UK_2',
  TOURIST_GROUP: 'US_0',
  WEALTHY_DINER: 'UK_0',
};

function makePortraitSvg(st: PortraitSpec): string {
  const collarMarkup =
    st.collar === 'kimono'
      ? `<path d="M32 64 L52 88 L45 96 L24 72 Z" fill="${st.shirt}" stroke="#241410" stroke-width="1.5"/>
         <path d="M64 64 L44 88 L51 96 L72 72 Z" fill="${st.accent}" stroke="#241410" stroke-width="1.5"/>`
      : st.collar === 'mandarin'
        ? `<rect x="40" y="61" width="16" height="8" rx="3" fill="${st.coat}" stroke="#241410" stroke-width="1.6"/>
           <line x1="48" y1="69" x2="48" y2="96" stroke="${st.accent}" stroke-width="2.4"/>
           <line x1="44" y1="76" x2="52" y2="76" stroke="${st.accent}" stroke-width="1.8"/>
           <line x1="44" y1="84" x2="52" y2="84" stroke="${st.accent}" stroke-width="1.8"/>`
        : st.collar === 'tweed'
          ? `<path d="M36 64 L48 83 L60 64 Z" fill="${st.shirt}"/>
             <polygon points="48,68 42,74 48,79 54,74" fill="${st.accent}" stroke="#241410" stroke-width="1.2"/>`
          : `<path d="M38 64 L48 80 L58 64 Z" fill="${st.shirt}"/>
             <path d="M45 70 L51 70 L49 85 L47 85 Z" fill="${st.accent}"/>`;

  const glassesMarkup =
    st.glasses === 'round'
      ? `<circle cx="41" cy="41" r="5.5" fill="rgba(255,255,255,0.12)" stroke="#2a2220" stroke-width="1.8"/>
         <circle cx="55" cy="41" r="5.5" fill="rgba(255,255,255,0.12)" stroke="#2a2220" stroke-width="1.8"/>
         <line x1="46.5" y1="41" x2="49.5" y2="41" stroke="#2a2220" stroke-width="1.8"/>`
      : st.glasses === 'square'
        ? `<rect x="35" y="36.5" width="11.5" height="8.5" rx="2" fill="rgba(255,255,255,0.12)" stroke="#241e1d" stroke-width="1.8"/>
           <rect x="49.5" y="36.5" width="11.5" height="8.5" rx="2" fill="rgba(255,255,255,0.12)" stroke="#241e1d" stroke-width="1.8"/>
           <line x1="46.5" y1="40.5" x2="49.5" y2="40.5" stroke="#241e1d" stroke-width="1.8"/>`
        : '';

  const hatMarkup =
    st.hat === 'bowler'
      ? `<ellipse cx="48" cy="23" rx="26" ry="5" fill="#1f1b1a" stroke="#120d0c" stroke-width="2"/>
         <path d="M31 22 C31 8 65 8 65 22 Z" fill="#2c2624" stroke="#120d0c" stroke-width="2"/>
         <rect x="32" y="18" width="32" height="3.5" fill="${st.accent}"/>`
      : st.hat === 'hachimaki'
        ? `<rect x="29" y="24" width="38" height="5.5" rx="2" fill="#faf6ee" stroke="#241410" stroke-width="1.6"/>
           <circle cx="48" cy="26.7" r="2.2" fill="#d9382b"/>`
        : st.hat === 'kanzashi'
          ? `<line x1="56" y1="15" x2="72" y2="24" stroke="#f5d378" stroke-width="2.5"/>
             <circle cx="66" cy="21" r="4.5" fill="#f06e88" stroke="#241410" stroke-width="1.3"/>
             <circle cx="66" cy="21" r="1.6" fill="#fff2a6"/>`
          : st.hat === 'beret'
            ? `<ellipse cx="48" cy="18" rx="22" ry="8" fill="${st.coat}" stroke="#241410" stroke-width="2"/>`
            : st.hat === 'cap'
              ? `<path d="M30 26 C32 14 64 14 66 26 Z" fill="${st.coat}" stroke="#241410" stroke-width="2"/>
                 <rect x="28" y="24" width="33" height="4" rx="2" fill="${st.accent}"/>`
              : st.hat === 'sunhat'
                ? `<ellipse cx="48" cy="24" rx="28" ry="6" fill="#e8c97e" stroke="#241410" stroke-width="2"/>
                   <path d="M33 23 C35 12 61 12 63 23 Z" fill="#e8c97e" stroke="#241410" stroke-width="2"/>`
                : '';

  const beardMarkup =
    st.beard === 'mustache'
      ? `<path d="M40 47 Q44 44 48 47 Q52 44 56 47" fill="none" stroke="${st.hair}" stroke-width="3" stroke-linecap="round"/>`
      : st.beard === 'goatee'
        ? `<path d="M42 52 Q48 59 54 52" fill="${st.hair}" opacity="0.88"/>`
        : '';

  const backHairMarkup =
    st.hairStyle === 'long' || st.hairStyle === 'bob'
      ? `<path d="M26 36 C24 58 28 ${st.hairStyle === 'long' ? 76 : 64} 34 ${st.hairStyle === 'long' ? 78 : 66} L62 ${st.hairStyle === 'long' ? 78 : 66} C68 ${st.hairStyle === 'long' ? 76 : 64} 72 58 70 36 Z" fill="${st.hair}" stroke="#241410" stroke-width="2"/>`
      : st.hairStyle === 'bun'
        ? `<circle cx="48" cy="17" r="11" fill="${st.hair}" stroke="#241410" stroke-width="2"/>`
        : st.hairStyle === 'curly'
          ? `<circle cx="30" cy="34" r="9" fill="${st.hair}"/><circle cx="66" cy="34" r="9" fill="${st.hair}"/><circle cx="32" cy="46" r="8" fill="${st.hair}"/><circle cx="64" cy="46" r="8" fill="${st.hair}"/>`
          : '';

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
    <path d="M14 96 C16 70 30 64 48 64 C66 64 80 70 82 96 Z" fill="${st.coat}" stroke="#241410" stroke-width="2.4"/>
    ${collarMarkup}
    <rect x="42" y="54" width="12" height="14" rx="4" fill="${st.skin}"/>
    ${backHairMarkup}
    <ellipse cx="48" cy="40" rx="18" ry="20" fill="${st.skin}" stroke="#241410" stroke-width="2.2"/>
    <path d="M29 37 C29 20 38 15 48 15 C58 15 67 20 67 37 C62 28 56 26 48 26 C40 26 34 28 29 37 Z" fill="${st.hair}" stroke="#241410" stroke-width="2"/>
    ${hatMarkup}
    <circle cx="41" cy="41" r="2.4" fill="#241410"/>
    <circle cx="55" cy="41" r="2.4" fill="#241410"/>
    <circle cx="40.3" cy="40.2" r="0.8" fill="#ffffff"/>
    <circle cx="54.3" cy="40.2" r="0.8" fill="#ffffff"/>
    <ellipse cx="37" cy="46" rx="3" ry="1.5" fill="#e07070" opacity="0.32"/>
    <ellipse cx="59" cy="46" rx="3" ry="1.5" fill="#e07070" opacity="0.32"/>
    <path d="M43 49 Q48 53 53 49" fill="none" stroke="#6e3a2c" stroke-width="2" stroke-linecap="round"/>
    ${beardMarkup}
    ${glassesMarkup}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CACHE: Record<string, string> = {};

export function getNationPortrait(portraitId: string): string {
  if (!CACHE[portraitId]) {
    const spec = NATION_PORTRAITS[portraitId] ?? NATION_PORTRAITS.HK_0;
    CACHE[portraitId] = makePortraitSvg(spec);
  }
  return CACHE[portraitId];
}

export function pickNationPortraitId(nat: NationalityCode, rng: () => number): string {
  const idx = Math.floor(rng() * 5);
  return `${nat}_${idx}`;
}

export function getCustomerPortrait(archetypeId: CustomerArchetypeId, portraitId?: string): string {
  if (archetypeId === 'FOOD_CRITIC_VIP') return SHOWCASE_ART['critic-vip'];
  const key = portraitId && NATION_PORTRAITS[portraitId] ? portraitId : ARCH_DEFAULT_PORTRAIT[archetypeId];
  return getNationPortrait(key);
}
