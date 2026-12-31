import * as THREE from 'three';
import { applySelectiveOutline, hexToRgb } from '../palette';

export type SpritePose =
  | 'idle'
  | 'idle2'
  | 'walk1'
  | 'walk2'
  | 'carry'
  | 'carry2'
  | 'cook'
  | 'cook2'
  | 'sit'
  | 'eat';
export type SpriteDir = 'front' | 'back';

type HairStyle = 'short' | 'parted' | 'bob' | 'long' | 'bun' | 'spiky' | 'elder' | 'wavy';
type OutfitStyle = 'chef' | 'waiter' | 'suit' | 'dress' | 'casual' | 'trench';

export interface CharacterPalette {
  skin: string;
  skinShadow: string;
  hair: string;
  outfit: string;
  outfitShade: string;
  pants: string;
  shoes: string;
  accent?: string;
  hat?: 'toque' | 'hachimaki' | 'updo' | 'beret' | 'sunhat' | 'fedora' | 'monocle' | 'none';
  hairStyle?: HairStyle;
  outfitStyle?: OutfitStyle;
  glasses?: boolean;
  briefcase?: boolean;
  apron?: boolean;
  mustache?: boolean;
}

const CHARACTER_PRESETS: Record<string, CharacterPalette> = {
  // --- 9 Distinct Chefs ---
  chef_a: {
    skin: '#F3C8A0', skinShadow: '#C68D66', hair: '#5C4236',
    outfit: '#F6F1E6', outfitShade: '#C6B9AA', pants: '#343846', shoes: '#261A16',
    accent: '#C4323B', hat: 'toque', hairStyle: 'parted', outfitStyle: 'chef', apron: true, mustache: true,
  },
  chef_b: {
    skin: '#F5D0AA', skinShadow: '#CB956E', hair: '#2D211E',
    outfit: '#F6F1E6', outfitShade: '#C2B7A8', pants: '#3E4252', shoes: '#261A16',
    accent: '#D49B3E', hat: 'toque', hairStyle: 'short', outfitStyle: 'chef', apron: true,
  },
  chef_c: {
    skin: '#EABC94', skinShadow: '#BE8762', hair: '#3B2C28',
    outfit: '#F2ECE0', outfitShade: '#C0B4A4', pants: '#2C2F3A', shoes: '#211614',
    accent: '#7A3E99', hat: 'toque', hairStyle: 'short', outfitStyle: 'chef', apron: true,
  },
  chef_pastry: {
    skin: '#F9D9BD', skinShadow: '#D49E7C', hair: '#E2B44E',
    outfit: '#FDF6E9', outfitShade: '#D2C3AC', pants: '#6E4C3C', shoes: '#4A2E20',
    accent: '#E07A8C', hat: 'beret', hairStyle: 'wavy', outfitStyle: 'chef', apron: true,
  },
  chef_anna: {
    skin: '#F5CEAE', skinShadow: '#CB9573', hair: '#723C24',
    outfit: '#F6F1E6', outfitShade: '#C6B9AA', pants: '#2B3A32', shoes: '#261A16',
    accent: '#2D8A4E', hat: 'toque', hairStyle: 'long', outfitStyle: 'chef', apron: true,
  },
  chef_saucier: {
    skin: '#EBC09A', skinShadow: '#C28A64', hair: '#2A221E',
    outfit: '#F4EFE4', outfitShade: '#C2B7A6', pants: '#262A34', shoes: '#1E1614',
    accent: '#C89B54', hat: 'toque', hairStyle: 'parted', outfitStyle: 'chef', apron: true,
  },
  chef_steak: {
    skin: '#E3AF88', skinShadow: '#B87E58', hair: '#4D3322',
    outfit: '#343038', outfitShade: '#1D1A21', pants: '#24222A', shoes: '#1A1412',
    accent: '#D9533B', hat: 'hachimaki', hairStyle: 'spiky', outfitStyle: 'chef', apron: true,
  },
  chef_iga: {
    skin: '#EDC29D', skinShadow: '#C4926D', hair: '#30343E',
    outfit: '#F2EFE8', outfitShade: '#C2BCB2', pants: '#222A3C', shoes: '#1A1616',
    accent: '#2D4A7A', hat: 'hachimaki', hairStyle: 'short', outfitStyle: 'chef', apron: true,
  },
  chef_mario: {
    skin: '#F0C5A2', skinShadow: '#C6906B', hair: '#DBD7D0',
    outfit: '#F6F1E6', outfitShade: '#C6B9AA', pants: '#3C3430', shoes: '#261C18',
    accent: '#C9382B', hat: 'toque', hairStyle: 'elder', outfitStyle: 'chef', glasses: true, mustache: true, apron: true,
  },
  // --- 9 Distinct Waiters ---
  waiter_sakura: {
    skin: '#F9D6BA', skinShadow: '#D4A180', hair: '#5E3824',
    outfit: '#2C2936', outfitShade: '#181620', pants: '#262430', shoes: '#211814',
    accent: '#C93E4A', hairStyle: 'bob', outfitStyle: 'waiter', apron: true,
  },
  waiter_satomi: {
    skin: '#F5D1B4', skinShadow: '#CE9C7C', hair: '#28242A',
    outfit: '#322E3A', outfitShade: '#1B1922', pants: '#2A2832', shoes: '#1E1614',
    accent: '#6EA8DC', hairStyle: 'long', outfitStyle: 'waiter', apron: true, glasses: true,
  },
  waiter_ajian: {
    skin: '#F0C6A2', skinShadow: '#C8926E', hair: '#BA8944',
    outfit: '#332A28', outfitShade: '#1C1615', pants: '#2C2A32', shoes: '#1E1614',
    accent: '#D4A64A', hairStyle: 'spiky', outfitStyle: 'waiter', apron: true,
  },
  waiter_bruno: {
    skin: '#E6B690', skinShadow: '#BD8660', hair: '#5C3A24',
    outfit: '#45272A', outfitShade: '#261416', pants: '#28262C', shoes: '#1E1614',
    accent: '#FAF4E8', hairStyle: 'parted', outfitStyle: 'waiter', apron: true, mustache: true,
  },
  waiter_chihiro: {
    skin: '#FAD9C0', skinShadow: '#D6A584', hair: '#242028',
    outfit: '#322738', outfitShade: '#1A1420', pants: '#2A2230', shoes: '#1C141C',
    accent: '#F5DDA4', hat: 'updo', hairStyle: 'bun', outfitStyle: 'waiter', apron: true,
  },
  waiter_salvatore: {
    skin: '#F3CCA8', skinShadow: '#CC9A76', hair: '#2A2628',
    outfit: '#283646', outfitShade: '#16202B', pants: '#222832', shoes: '#1A1616',
    accent: '#B52B37', hairStyle: 'parted', outfitStyle: 'waiter', apron: true, glasses: true,
  },
  waiter_serina: {
    skin: '#F9D6BC', skinShadow: '#D4A282', hair: '#7D4B2E',
    outfit: '#6E2034', outfitShade: '#3E111D', pants: '#28242C', shoes: '#1E1616',
    accent: '#F5D56B', hairStyle: 'wavy', outfitStyle: 'waiter', apron: true,
  },
  waiter_f: {
    skin: '#F9D5B9', skinShadow: '#D4A180', hair: '#5E3824',
    outfit: '#2C2936', outfitShade: '#181620', pants: '#262430', shoes: '#211814',
    accent: '#B52B37', hairStyle: 'bob', outfitStyle: 'waiter', apron: true,
  },
  waiter_m: {
    skin: '#F0C6A2', skinShadow: '#C8926E', hair: '#2D2422',
    outfit: '#332A28', outfitShade: '#1C1615', pants: '#2C2A32', shoes: '#1E1614',
    accent: '#B52B37', hairStyle: 'short', outfitStyle: 'waiter', apron: true,
  },
  // --- 21 Distinct Customers ---
  cust_salaryman: {
    skin: '#ECBE98', skinShadow: '#C28B65', hair: '#282422',
    outfit: '#414B60', outfitShade: '#262D3B', pants: '#2E3444', shoes: '#201A16',
    accent: '#C4383E', hairStyle: 'parted', outfitStyle: 'suit', briefcase: true,
  },
  cust_salaryman_tan: {
    skin: '#F0C4A0', skinShadow: '#C7906B', hair: '#3D2C22',
    outfit: '#8F765A', outfitShade: '#5E4B37', pants: '#4E4032', shoes: '#281E16',
    accent: '#2B5B87', hairStyle: 'parted', outfitStyle: 'suit', briefcase: true, glasses: true,
  },
  cust_office_f: {
    skin: '#F7D1B4', skinShadow: '#D09D7B', hair: '#523224',
    outfit: '#CC6E6C', outfitShade: '#964746', pants: '#3C343A', shoes: '#30201C',
    accent: '#F5E4C8', hairStyle: 'long', outfitStyle: 'dress',
  },
  cust_office_teal: {
    skin: '#F4CEB0', skinShadow: '#CD9B7A', hair: '#262226',
    outfit: '#3A8082', outfitShade: '#225254', pants: '#2E343E', shoes: '#211C20',
    accent: '#FAF4E8', hairStyle: 'bob', outfitStyle: 'dress', glasses: true,
  },
  cust_blonde_lady: {
    skin: '#FADAC2', skinShadow: '#D5A684', hair: '#E5B850',
    outfit: '#DB6FA2', outfitShade: '#A24673', pants: '#A24673', shoes: '#4A2235',
    accent: '#FFF5E4', hat: 'updo', hairStyle: 'bun', outfitStyle: 'dress',
  },
  cust_couple_m: {
    skin: '#F0C59E', skinShadow: '#C8926C', hair: '#563B2A',
    outfit: '#3E756E', outfitShade: '#244A46', pants: '#443932', shoes: '#2A1E16',
    accent: '#F2DFC4', hairStyle: 'short', outfitStyle: 'casual',
  },
  cust_couple_f_red: {
    skin: '#F9D8BE', skinShadow: '#D4A482', hair: '#733426',
    outfit: '#BD3842', outfitShade: '#821F27', pants: '#821F27', shoes: '#381519',
    accent: '#F5DDA4', hat: 'beret', hairStyle: 'wavy', outfitStyle: 'dress',
  },
  cust_cool_guy: {
    skin: '#E6B790', skinShadow: '#BE8660', hair: '#262226',
    outfit: '#34313C', outfitShade: '#1D1B23', pants: '#364052', shoes: '#1D191C',
    accent: '#D9A648', hairStyle: 'spiky', outfitStyle: 'casual', glasses: true,
  },
  cust_student_m: {
    skin: '#F3CBAE', skinShadow: '#CE9874', hair: '#3D2920',
    outfit: '#4273B0', outfitShade: '#264B78', pants: '#524C46', shoes: '#B83F38',
    accent: '#F5E8CE', hairStyle: 'spiky', outfitStyle: 'casual',
  },
  cust_student_cap: {
    skin: '#ECBE98', skinShadow: '#C28D68', hair: '#2D2420',
    outfit: '#409160', outfitShade: '#24603C', pants: '#3A4558', shoes: '#EAE2D5',
    accent: '#F5D55B', hat: 'sunhat', hairStyle: 'short', outfitStyle: 'casual',
  },
  cust_student_hoodie: {
    skin: '#F9D5B9', skinShadow: '#D4A280', hair: '#AA4E35',
    outfit: '#DE7E3A', outfitShade: '#A6551E', pants: '#383F52', shoes: '#2D2725',
    accent: '#FFF5E8', hairStyle: 'bob', outfitStyle: 'casual',
  },
  cust_student_f: {
    skin: '#F9D7BC', skinShadow: '#D5A584', hair: '#6D3D2B',
    outfit: '#E8A842', outfitShade: '#B67922', pants: '#3E506E', shoes: '#5E3929',
    accent: '#FFF5E8', hairStyle: 'wavy', outfitStyle: 'dress',
  },
  cust_family_dad: {
    skin: '#E9B992', skinShadow: '#C08862', hair: '#47362A',
    outfit: '#527192', outfitShade: '#304760', pants: '#625648', shoes: '#38271C',
    accent: '#E8D5B8', hairStyle: 'parted', outfitStyle: 'casual', mustache: true,
  },
  cust_family_mom: {
    skin: '#F6D1B4', skinShadow: '#D09E7C', hair: '#623A2A',
    outfit: '#DC8F6E', outfitShade: '#A86145', pants: '#5C443D', shoes: '#3D2923',
    accent: '#FFF5E8', hairStyle: 'bob', outfitStyle: 'dress',
  },
  cust_senior_m: {
    skin: '#E6B996', skinShadow: '#BE8964', hair: '#C6C2BC',
    outfit: '#725F4A', outfitShade: '#4B3C2E', pants: '#4D4640', shoes: '#2B221D',
    accent: '#D4C5AE', hairStyle: 'elder', outfitStyle: 'suit', glasses: true, mustache: true,
  },
  cust_senior_m2: {
    skin: '#ECC1A0', skinShadow: '#C49470', hair: '#DEDAD3',
    outfit: '#4B5E4C', outfitShade: '#2D3C2E', pants: '#423E3A', shoes: '#261F1A',
    accent: '#C99A49', hairStyle: 'elder', outfitStyle: 'suit',
  },
  cust_senior_f: {
    skin: '#EFCFB6', skinShadow: '#C89F84', hair: '#D2CDC5',
    outfit: '#7E577C', outfitShade: '#533552', pants: '#523E51', shoes: '#30202D',
    accent: '#F5DFC6', hat: 'updo', hairStyle: 'bun', outfitStyle: 'dress',
  },
  cust_tourist: {
    skin: '#E3B088', skinShadow: '#BA825A', hair: '#4F3725',
    outfit: '#3EA38A', outfitShade: '#246E5C', pants: '#BC9F76', shoes: '#543D28',
    accent: '#F5D55B', hat: 'sunhat', hairStyle: 'short', outfitStyle: 'casual',
  },
  cust_artist: {
    skin: '#F5CFB4', skinShadow: '#CE9B7A', hair: '#2D242A',
    outfit: '#EFE8DB', outfitShade: '#4A5060', pants: '#2D2B34', shoes: '#201A1A',
    accent: '#C9343B', hat: 'beret', hairStyle: 'bob', outfitStyle: 'casual',
  },
  cust_wealthy: {
    skin: '#F5CFB2', skinShadow: '#CE9B78', hair: '#544236',
    outfit: '#822238', outfitShade: '#4F101F', pants: '#30282D', shoes: '#1F161A',
    accent: '#F5D26B', hat: 'beret', hairStyle: 'long', outfitStyle: 'dress',
  },
  cust_critic: {
    skin: '#EFCFB8', skinShadow: '#C7997B', hair: '#CCC8C2',
    outfit: '#9B7650', outfitShade: '#66492D', pants: '#382F29', shoes: '#221914',
    accent: '#F5D56B', hat: 'fedora', hairStyle: 'elder', outfitStyle: 'trench', glasses: true, briefcase: true, mustache: true,
  },
};

export interface CharacterAtlas {
  atlas: THREE.CanvasTexture;
  getUv(key: string, dir: SpriteDir, pose: SpritePose): { u0: number; v0: number; du: number; dv: number };
}

/**
 * Hand-sculpted 16-bit Octopath Traveler pixel-matrix sprites:
 * 32x36 crisp pixel grid (character stands ~27-30px tall with tapered shoulders, pinched waist,
 * flared coat/skirt hem, curved hair tufts, 1x2 Octopath eyes, angled arms, and staggered 3/4 boots).
 */
const CELL_W = 32;
const CELL_H = 36;
const PAD = 2;
const STRIDE_W = CELL_W + PAD * 2;
const STRIDE_H = CELL_H + PAD * 2;
const POSES: SpritePose[] = ['idle', 'idle2', 'walk1', 'walk2', 'carry', 'carry2', 'cook', 'cook2', 'sit', 'eat'];

interface ColorRamp {
  deep: string;
  dark: string;
  base: string;
  hi: string;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbHex(r: number, g: number, b: number): string {
  return `#${clampByte(r).toString(16).padStart(2, '0')}${clampByte(g).toString(16).padStart(2, '0')}${clampByte(b).toString(16).padStart(2, '0')}`;
}

/** Hue-shifted 4-tone 16-bit JRPG color ramp (warm highlights, cool sepia-plum shadows). */
function makeRamp(hex: string, darkHex?: string): ColorRamp {
  const [r, g, b] = hexToRgb(hex);
  const [dr, dg, db] = darkHex ? hexToRgb(darkHex) : [r * 0.66 - 5, g * 0.62 - 6, b * 0.72 + 3];
  return {
    deep: rgbHex(dr * 0.54 + 10, dg * 0.48 + 6, db * 0.58 + 8),
    dark: rgbHex(dr, dg, db),
    base: hex,
    hi: rgbHex(r + (255 - r) * 0.36 + 6, g + (255 - g) * 0.32 + 4, b + (255 - b) * 0.2),
  };
}

type SymbolMap = Record<string, string>;

function blitGrid(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  rows: readonly string[],
  colors: SymbolMap
): void {
  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    const py = oy + dy + r;
    if (py < oy || py >= oy + CELL_H) continue;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '.' || ch === ' ') continue;
      const col = colors[ch];
      if (!col) continue;
      const px = ox + dx + c;
      if (px < ox || px >= ox + CELL_W) continue;
      ctx.fillStyle = col;
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

/* ============================================================================
 * HAND-SCULPTED OCTOPATH TRAVELER PIXEL-ART MATRICES
 * Palette Symbols:
 *   O = internal dark sepia crease (#241512)
 *   S = skin base, s = skin shadow, L = skin highlight, E = 1x2 eye (#1B110E), R = soft blush
 *   H = hair highlight, h = hair base, d = hair shadow, D = hair deep
 *   C = outfit highlight, c = outfit base, k = outfit shadow, K = outfit deep
 *   W = white highlight, w = white base, u = white shadow (shirts, aprons, toque)
 *   A = accent highlight, a = accent base, q = accent shadow (ties, scarves, sashes)
 *   P = pants highlight, p = pants base, n = pants shadow
 *   B = boot highlight, b = boot base, m = boot shadow
 *   G = gold bright, g = gold shadow
 *   T = steel/silver bright, t = steel/silver mid, z = steel/silver dark
 *   F = flame bright, f = flame orange
 * ============================================================================ */

// --- 1. HEAD BASE (12x10, anchored at x=10, y=8) ---
const HEAD_FRONT: readonly string[] = [
  '...ssssss...',
  '..sSSSSSSs..',
  '.sSSSSSSSSs.',
  '.sSSLLLLSSs.',
  '.ssSELLELSs.',
  '.ssSELLELSs.',
  '..sSRLLSRs..',
  '..ssSSSSss..',
  '...ssSSss...',
  '....sOOs....',
];

const HEAD_EAT: readonly string[] = [
  '...ssssss...',
  '..sSSSSSSs..',
  '.sSSSSSSSSs.',
  '.sSSLLLLSSs.',
  '.ssSLLLLLSs.',
  '.ssEELLLEEs.',
  '..sRRLLSRRs.',
  '..ssSSSSss..',
  '...ssSSss...',
  '....sOOs....',
];

const HEAD_BACK: readonly string[] = [
  '...hhhhhh...',
  '..hHHHHHHh..',
  '.hHHhhhhHHh.',
  '.dhhhhhhhdd.',
  '.dhhhhhhhdd.',
  '.ddhhhhhddd.',
  '..ddhhhddd..',
  '..dddddddd..',
  '...dDDDDd...',
  '....sOOs....',
];

// --- 2. HAIR TEMPLATES (16x16, anchored at x=8, y=6) ---
const HAIR_FRONT_MAP: Record<HairStyle, readonly string[]> = {
  parted: [
    '.....dhhhhd.....',
    '....hHHHHHHh....',
    '...hHHhhhhHHh...',
    '..dhhhhhhdhhhd..',
    '..dhhdhhd.ddhd..',
    '..dh........dd..',
    '..dd............',
  ],
  short: [
    '.....dhhhd......',
    '....hHHHHHh.....',
    '...hHHhhhHHh....',
    '..dhhhhhhhhdd...',
    '..dhhd.dhh.dd...',
    '..dd............',
  ],
  spiky: [
    '....h..hh..h....',
    '...hHhhHHhhHh...',
    '..dHHhhhhhhHHd..',
    '..dhhhhhhhhhhd..',
    '.ddhd.dh.d.ddhd.',
    '..dd........dd..',
  ],
  bob: [
    '.....dhhhhd.....',
    '....hHHHHHHh....',
    '...hHHhhhhHHh...',
    '..dhhhhhhhhhhd..',
    '..dhhd.dh.dhhd..',
    '..dh........hd..',
    '..dh........hd..',
    '..dd........dd..',
    '...d........d...',
  ],
  long: [
    '.....dhhhhd.....',
    '....hHHHHHHh....',
    '...hHHhhhhHHh...',
    '..dhhhhhhhhhhd..',
    '..dhhd.dh.dhhd..',
    '..dh........hd..',
    '..dh........hd..',
    '..dh........hd..',
    '.ddh........hdd.',
    '.dd..........dd.',
  ],
  wavy: [
    '.....dhhhhd.....',
    '....hHHHHHHh....',
    '...hHHhhhhHHh...',
    '..dhhhhhhhhhhd..',
    '..dhhd.dh.dhhd..',
    '.ddh........hdd.',
    '..dh........hd..',
    '.ddh........hdd.',
    '.dd..........dd.',
  ],
  bun: [
    '......hHHh......',
    '.....dHHHHd.....',
    '.....daaadd.....',
    '....hHHHHHHh....',
    '...hHHhhhhHHh...',
    '..dhhhhhhhhhhd..',
    '..dhhd.dh.dhhd..',
    '..dd........dd..',
  ],
  elder: [
    '.....dhhhhd.....',
    '....hHHHHHHh....',
    '...hHHhhhhHHh...',
    '..dhhhd..dhhhd..',
    '..dh........hd..',
    '..dd........dd..',
  ],
};

// Back cascading hair behind torso (16x11, anchored at x=8, y=13)
const LONG_HAIR_BACK_LAYER: readonly string[] = [
  '..ddhhhhhhhhdd..',
  '.ddhhhhhhhhhhdd.',
  '.dhhddhhhhddhhd.',
  '.dhhdhhhhhhdhhd.',
  '.ddhdhhhhhhdhdd.',
  '..ddhhhhhhhhdd..',
  '..ddhdddddhddd..',
  '...dd..dd..dd...',
];

const WAVY_HAIR_BACK_LAYER: readonly string[] = [
  '..ddhhhhhhhhdd..',
  '.ddhhhhhhhhhhdd.',
  '.dhhddhhhhddhhd.',
  '..ddhhhhhhhhdd..',
  '.ddhddddddddhdd.',
  '..dd........dd..',
];

// --- 3. SIGNATURE HAT OVERLAYS (18x10, anchored at x=7, y=1) ---
const HAT_TOQUE: readonly string[] = [
  '......uWWWu.......',
  '....uWWuWuWWu.....',
  '...uWWuWWWuWWu....',
  '...uWWuWWWuWWu....',
  '...uwwuwwwuwwu....',
  '....uwwwwwwwu.....',
  '....uuuuuuuuu.....',
];

const HAT_HACHIMAKI: readonly string[] = [
  '..................',
  '..................',
  '..................',
  '..................',
  '..................',
  '..................',
  '....uWWWWWWWWu....',
  '..uuaaaaaaaaaau...',
  '.uu...............',
];

const HAT_BERET: readonly string[] = [
  '........K.........',
  '......kCCCk.......',
  '....kCCCCCCck.....',
  '...kcccccccckk....',
  '....kkkkkkkkk.....',
];

const HAT_SUNHAT: readonly string[] = [
  '..................',
  '..................',
  '......gGGg........',
  '.....gGGGGg.......',
  '....gaaaaaag......',
  '..ggGGGGGGGGgg....',
  '.gggggggggggggg...',
];

const HAT_FEDORA: readonly string[] = [
  '..................',
  '..................',
  '.....kCCCCk.......',
  '.....kcccck.......',
  '....kGGGGGgk......',
  '..kkcccccccckk....',
  '.kkkkkkkkkkkkkk...',
];

// --- 4. SCULPTED OCTOPATH TORSO + GARMENT + ANGLED ARMS (18x13, anchored at x=7, y=17) ---
// Notice the authentic sloping shoulders, 1px dark arm-body creases, pinched waist & flared hem!
function getTorsoGrid(style: OutfitStyle, dir: SpriteDir, pose: SpritePose): readonly string[] {
  const isCarry = pose === 'carry' || pose === 'carry2';
  const isCook = pose === 'cook' || pose === 'cook2';
  const isEat = pose === 'eat';
  const front = dir === 'front';

  if (style === 'chef') {
    if (front) {
      return [
        '.....kAAaaAk......',
        '....cCWWWWCCk.....',
        '...cCOcWWcOCck....',
        '..cCkOcWCOcOck....',
        '..kckOcuucOkck....',
        '..kS.OuuuuO.Sk....',
        '..s..uWWWWu..s....',
        '....uWWwwWWu......',
        '....uwWwwWwu......',
        '....uwwuuwwu......',
        '.....uuuuuu.......',
      ];
    }
    return [
      '.....kAAaaAk......',
      '....kCCCCCCkk.....',
      '...kcOccccOkck....',
      '..kckOccccOkck....',
      '..kckOkkkkOkck....',
      '..kS.OWWWWO.Sk....',
      '..s..uWuuWu..s....',
      '....uWWWWWWu......',
      '....uwwuuwwu......',
      '....uwwuuwwu......',
      '.....uuuuuu.......',
    ];
  }

  if (style === 'waiter') {
    if (front) {
      return [
        '.....kWAAWk.......',
        '....kCWWWWCk......',
        '...kcOWaaWOkc.....',
        '..kckOcWWcOkck....',
        '..kckOkcGckOck....',
        '..kS.OOOOOO.Sk....',
        '..s..uWWWWu..s....',
        '....uWWwwWWu......',
        '....uWwwwwWu......',
        '....uwwuuwwu......',
        '....uuuuuuuu......',
      ];
    }
    return [
      '.....kcccck.......',
      '....kCCCCCCk......',
      '...kcOccccOkc.....',
      '..kckOccccOkck....',
      '..kckOkkkkOkck....',
      '..kS.uWWWWu.Sk....',
      '..s..uWuuWu..s....',
      '....uWWwwWWu......',
      '....uwwuuwwu......',
      '....uwwuuwwu......',
      '....uuuuuuuu......',
    ];
  }

  if (style === 'dress') {
    if (front) {
      return [
        '.....qAAAAq.......',
        '....cCaaaaCCk.....',
        '...cCOcCCcOck.....',
        '..cCkOkcckOkck....',
        '..kS.qaGGaq.Sk....',
        '..s.kCCccCCk.s....',
        '...kCCcCccCCk.....',
        '...kCcCccCcCk.....',
        '..kCcCccccCcCk....',
        '..kcckcccckcck....',
        '..qAAaAAAAaAAq....',
      ];
    }
    return [
      '.....qAAAAq.......',
      '....kCCCCCCkk.....',
      '...kcOccccOck.....',
      '..kckOkcckOkck....',
      '..kS.qaaaaq.Sk....',
      '..s.kCCCCCCk.s....',
      '...kCcCccCcCk.....',
      '...kCcCccCcCk.....',
      '..kCckcccckCCk....',
      '..kcckcccckcck....',
      '..qaaaaaaaaaaq....',
    ];
  }

  if (style === 'trench') {
    if (front) {
      return [
        '....kCAWWACk......',
        '...kCCWaaWCCk.....',
        '..kcCOcWWcOCck....',
        '..kckOkcaCkOck....',
        '..kckOOGGOOkck....',
        '..kS.kCCcCCk.Sk...',
        '..s..kCcOcCk..s...',
        '....kCCcOcCCk.....',
        '....kCccOccCk.....',
        '...kCcckOkccCk....',
        '...kkkkk.kkkkk....',
      ];
    }
    return [
      '....kCCCCCCk......',
      '...kCCCCCCCCk.....',
      '..kccOccccOcck....',
      '..kckOccccOkck....',
      '..kckOKKKKOkck....',
      '..kS.kCCCCk.Sk....',
      '..s..kCccCk..s....',
      '....kCCccCCk......',
      '....kCccccCk......',
      '...kCccOOccCk.....',
      '...kkkk..kkkk.....',
    ];
  }

  if (style === 'suit') {
    if (front) {
      return [
        '.....kWaaWk.......',
        '....kCWWWWCk......',
        '...kcOWaaWOkc.....',
        '..kckOcWaCOkck....',
        '..kckOkcckOkck....',
        '..kS.KKGGKK.Sk....',
        '..s..kCcOcCk..s...',
        '....kCCcOcCCk.....',
        '....kkkk.kkkk.....',
      ];
    }
    return [
      '.....kcccck.......',
      '....kCCCCCCk......',
      '...kcOccccOkc.....',
      '..kckOccccOkck....',
      '..kckOkkkkOkck....',
      '..kS.kCCCCk.Sk....',
      '..s..kCccCk..s....',
      '....kCckkcCk......',
      '....kkkk.kkkk.....',
    ];
  }

  // 'casual' — Octopath traveler layered tunic + fluttering scarf + waist belt!
  if (isCarry || isCook || isEat) {
    // Fallback keep same clean torso; action arm overlay paints over right side!
  }
  if (front) {
    return [
      '....qAAAAAAq......',
      '...qAACccCAAk.....',
      '..kcCOcCCcOck.....',
      '..kckOcCckOkck....',
      '..kckOKGGKOkck....',
      '..kS.kCCcCCk.Sk...',
      '..s..kCccCCk..s...',
      '....kCckkcCk......',
      '....kkk..kkk......',
    ];
  }
  return [
    '....qAAAAAAq......',
    '...qAACCCCAAk.....',
    '..kccOccccOck.....',
    '..kckOccccOkck....',
    '..kckOKKKKOkck....',
    '..kS.kCCCCk.Sk....',
    '..s..kCccCk..s....',
    '....kCckkcCk......',
    '....kkk..kkk......',
  ];
}

// --- 5. LEGS & STAGGERED 3/4 BOOTS (18x9, anchored at x=7, y=26) ---
const LEGS_IDLE: readonly string[] = [
  '.....nPPOPPp......',
  '.....nPpOpPp......',
  '.....npnOppn......',
  '....mbbm.Bbbm.....',
  '....bBBm.BBbm.....',
  '....mmmm.bBbm.....',
  '.........mmmm.....',
];

const LEGS_WALK1: readonly string[] = [
  '....nPPp.OPPp.....',
  '...nPpn...pPPp....',
  '..mbbm.....pPpn...',
  '..bBBm.....Bbbm...',
  '..mmmm.....BBbm...',
  '...........mmmm...',
];

const LEGS_WALK2: readonly string[] = [
  '.....nPPOpPp......',
  '.....nPp.OpPp.....',
  '....mbbm..Bbbm....',
  '....bBBm..BBbm....',
  '....mmmm..mmmm....',
];

const LEGS_SIT: readonly string[] = [
  '....nPPPPPPPn.....',
  '....npPPPPPPn.....',
  '....mbbm.Bbbm.....',
  '....mmmm.mmmm.....',
];

// --- 6. ACTION ARM + PROP OVERLAYS (anchored at x=17, y=12) ---
// Sleek flat silver serving tray so the floating dish sprite sits RIGHT on top of it!
const PROP_CARRY_1: readonly string[] = [
  '.............',
  '.............',
  '.............',
  '.............',
  '....tTTTTTTt.',
  '...zttttttttz',
  '.....OOSs....',
  '....kCCk.....',
  '...kCCk......',
  '..kcck.......',
];

const PROP_CARRY_2: readonly string[] = [
  '.............',
  '.............',
  '.............',
  '....tTTTTTTt.',
  '...zttttttttz',
  '.....OOSs....',
  '....kCCk.....',
  '...kCCk......',
  '..kcck.......',
];

// Chef sautéing with iron skillet + golden pixel flame sparks!
const PROP_COOK_1: readonly string[] = [
  '.............',
  '.............',
  '.............',
  '.............',
  '.........f...',
  '........tTTt.',
  '.....zztttttz',
  '...kCSszzzzz.',
  '..kCCk.......',
  '..kcck.......',
];

const PROP_COOK_2: readonly string[] = [
  '.............',
  '.............',
  '..........F..',
  '........fF.f.',
  '........tTTt.',
  '.....zztttttz',
  '...kCSszzzzz.',
  '..kCCk.......',
  '..kcck.......',
];

// Seated dining hand raising silver fork/chopsticks happily!
const PROP_EAT: readonly string[] = [
  '.............',
  '.............',
  '.............',
  'T............',
  '.t...........',
  '..Ss.........',
  '...kCk.......',
  '...kck.......',
];

function drawOctopathSprite(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  pal: CharacterPalette,
  dir: SpriteDir,
  pose: SpritePose
): void {
  const skinR = makeRamp(pal.skin, pal.skinShadow);
  const hairR = makeRamp(pal.hair);
  const outR = makeRamp(pal.outfit, pal.outfitShade);
  const pantR = makeRamp(pal.pants);
  const shoeR = makeRamp(pal.shoes);
  const accR = makeRamp(pal.accent ?? '#C9383E');
  const whiteR = makeRamp('#F7F1E5', '#C2B4A0');
  const goldR = makeRamp('#ECC25E', '#9C7126');

  const colors: SymbolMap = {
    O: '#241512',
    S: skinR.base,
    s: skinR.dark,
    L: skinR.hi,
    E: '#1A100D',
    R: '#DF9184',
    H: hairR.hi,
    h: hairR.base,
    d: hairR.dark,
    D: hairR.deep,
    C: outR.hi,
    c: outR.base,
    k: outR.dark,
    K: outR.deep,
    W: whiteR.hi,
    w: whiteR.base,
    u: whiteR.dark,
    A: accR.hi,
    a: accR.base,
    q: accR.dark,
    P: pantR.hi,
    p: pantR.base,
    n: pantR.dark,
    B: shoeR.hi,
    b: shoeR.base,
    m: shoeR.dark,
    G: goldR.hi,
    g: goldR.dark,
    T: '#EBF2FA',
    t: '#9AA6B8',
    z: '#383C48',
    F: '#FFE680',
    f: '#FF8430',
  };

  const style = pal.outfitStyle ?? 'casual';
  const hStyle = pal.hairStyle ?? 'short';
  const isSit = pose === 'sit' || pose === 'eat';
  const isWalk1 = pose === 'walk1' || pose === 'carry';
  const isWalk2 = pose === 'walk2' || pose === 'carry2';

  const sitDy = isSit ? 3 : 0;
  const breathDy = pose === 'idle2' ? 1 : 0;
  const strideDy = isWalk1 || isWalk2 ? -1 : 0;
  // +2px baseline shift anchors boots flush to the bottom edge (row 34 + 1px outline on row 35) so characters stand firmly on the floor!
  const groundShift = 2;
  const by = groundShift + sitDy + breathDy + strideDy;
  const hy = groundShift + sitDy + breathDy + (pose === 'cook2' ? -1 : strideDy);

  // 1. Long / wavy back hair layer behind shoulders
  if (hStyle === 'long') {
    blitGrid(ctx, ox, oy, 8, 14 + hy, LONG_HAIR_BACK_LAYER, colors);
  } else if (hStyle === 'wavy') {
    blitGrid(ctx, ox, oy, 8, 14 + hy, WAVY_HAIR_BACK_LAYER, colors);
  }

  // 2. Staggered 3/4 legs & sculpted boots
  const legsGrid = isSit ? LEGS_SIT : isWalk1 ? LEGS_WALK1 : isWalk2 ? LEGS_WALK2 : LEGS_IDLE;
  blitGrid(ctx, ox, oy, 7, groundShift + (isSit ? 27 : 26 + strideDy), legsGrid, colors);

  // 3. Sculpted Octopath torso, tailored garment & angled arms
  const torsoGrid = getTorsoGrid(style, dir, pose);
  blitGrid(ctx, ox, oy, 7, 17 + by, torsoGrid, colors);

  // Optional leather briefcase in left hand (salaryman / VIP critic)
  if (pal.briefcase && !isSit) {
    blitGrid(
      ctx,
      ox,
      oy,
      5,
      23 + by,
      ['.gGGg.', 'kcccck', 'kcGGck', 'kcccck', '.kkkk.'],
      { ...colors, c: '#5E3824', k: '#2C180F' }
    );
  }

  // 4. Sculpted 3/4 head & 1x2 Octopath face
  const headGrid = dir === 'back' ? HEAD_BACK : pose === 'eat' ? HEAD_EAT : HEAD_FRONT;
  blitGrid(ctx, ox, oy, 10, 8 + hy, headGrid, colors);

  // Optional mustache / spectacles (front view only)
  if (dir === 'front') {
    if (pal.mustache) {
      blitGrid(ctx, ox, oy, 13, 14 + hy, ['dhHhd'], colors);
    }
    if (pal.glasses) {
      const frameCol = pal.hat === 'fedora' || pal.hat === 'monocle' ? goldR.hi : '#2B2B38';
      blitGrid(
        ctx,
        ox,
        oy,
        13,
        12 + hy,
        ['g.g.g', 'gTgTg'],
        { g: frameCol, T: '#BCE6FF' }
      );
    }
  }

  // 5. Layered 4-tone Octopath pixel hairstyle
  if (dir === 'front') {
    const hairGrid = HAIR_FRONT_MAP[hStyle];
    const hairTopY = hStyle === 'bun' ? 4 : 6;
    blitGrid(ctx, ox, oy, 8, hairTopY + hy, hairGrid, colors);
  } else {
    // Back hair accents (bun / spiky crown tufts)
    if (hStyle === 'bun') {
      blitGrid(ctx, ox, oy, 12, 4 + hy, ['.hHHh.', 'dHHHHd', 'daaadd'], colors);
    } else if (hStyle === 'spiky') {
      blitGrid(ctx, ox, oy, 10, 5 + hy, ['..h..hh..h..', '.hHhhHHhhHh.'], colors);
    }
  }

  // 6. Signature pixel hats & headwear
  if (pal.hat === 'toque') {
    blitGrid(ctx, ox, oy, 7, 1 + hy, HAT_TOQUE, colors);
  } else if (pal.hat === 'hachimaki') {
    blitGrid(ctx, ox, oy, 7, 2 + hy, HAT_HACHIMAKI, colors);
  } else if (pal.hat === 'beret') {
    blitGrid(ctx, ox, oy, 7, 3 + hy, HAT_BERET, {
      ...colors,
      C: '#B8344E',
      c: '#841F35',
      k: '#4F101E',
      K: '#2E0A12',
    });
  } else if (pal.hat === 'sunhat') {
    blitGrid(ctx, ox, oy, 7, 2 + hy, HAT_SUNHAT, {
      ...colors,
      G: '#F2D68A',
      g: '#A6833E',
      a: '#B83232',
    });
  } else if (pal.hat === 'fedora') {
    blitGrid(ctx, ox, oy, 7, 2 + hy, HAT_FEDORA, {
      ...colors,
      C: '#6B5644',
      c: '#4A3A2D',
      k: '#2A1F18',
      G: goldR.hi,
      g: goldR.dark,
    });
  } else if (pal.hat === 'updo') {
    blitGrid(ctx, ox, oy, 17, 5 + hy, ['Ga', 'g.'], colors);
  }

  // 7. Expressive action arm + prop overlays (carry tray / cook pan / dining fork)
  if (pose === 'carry') {
    blitGrid(ctx, ox, oy, 17, 12 + by, PROP_CARRY_1, colors);
  } else if (pose === 'carry2') {
    blitGrid(ctx, ox, oy, 17, 12 + by, PROP_CARRY_2, colors);
  } else if (pose === 'cook') {
    blitGrid(ctx, ox, oy, 17, 12 + by, PROP_COOK_1, colors);
  } else if (pose === 'cook2') {
    blitGrid(ctx, ox, oy, 17, 12 + by, PROP_COOK_2, colors);
  } else if (pose === 'eat' && dir === 'front') {
    blitGrid(ctx, ox, oy, 17, 12 + by, PROP_EAT, colors);
  }
}

export function buildCharacterAtlas(): CharacterAtlas {
  const keys = Object.keys(CHARACTER_PRESETS);
  const cols = POSES.length * 2; // 10 poses x 2 directions = 20 cols
  const rows = keys.length;
  const atlasW = cols * STRIDE_W;
  const atlasH = rows * STRIDE_H;

  const canvas = document.createElement('canvas');
  canvas.width = atlasW;
  canvas.height = atlasH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const lookup = new Map<string, { u0: number; v0: number; du: number; dv: number }>();

  keys.forEach((key, rowIdx) => {
    const pal = CHARACTER_PRESETS[key];
    (['front', 'back'] as SpriteDir[]).forEach((dir, dirIdx) => {
      POSES.forEach((pose, poseIdx) => {
        const colIdx = dirIdx * POSES.length + poseIdx;
        const ox = colIdx * STRIDE_W + PAD;
        const oy = rowIdx * STRIDE_H + PAD;
        drawOctopathSprite(ctx, ox, oy, pal, dir, pose);
        applySelectiveOutline(ctx, ox - 1, oy - 1, CELL_W + 2, CELL_H + 2);

        const uv = {
          u0: (ox + 0.15) / atlasW,
          v0: 1 - (oy + CELL_H - 0.15) / atlasH,
          du: (CELL_W - 0.3) / atlasW,
          dv: (CELL_H - 0.3) / atlasH,
        };
        lookup.set(`${key}:${dir}:${pose}`, uv);
      });
    });
  });

  const atlas = new THREE.CanvasTexture(canvas);
  atlas.magFilter = THREE.NearestFilter;
  atlas.minFilter = THREE.NearestFilter;
  atlas.generateMipmaps = false;
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.needsUpdate = true;

  return {
    atlas,
    getUv(key, dir, pose) {
      return (
        lookup.get(`${key}:${dir}:${pose}`) ??
        lookup.get(`cust_salaryman:${dir}:${pose}`) ?? { u0: 0, v0: 0, du: 1 / cols, dv: 1 / rows }
      );
    },
  };
}
