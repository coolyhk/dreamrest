import * as THREE from 'three';
import { applySelectiveOutline } from '../palette';

export type SpritePose = 'idle' | 'walk1' | 'walk2' | 'carry' | 'cook' | 'sit';
export type SpriteDir = 'front' | 'back';

export interface CharacterPalette {
  skin: string;
  skinShadow: string;
  hair: string;
  outfit: string;
  outfitShade: string;
  pants: string;
  shoes: string;
  accent?: string;
  hat?: 'toque' | 'updo' | 'beret' | 'sunhat' | 'monocle' | 'none';
  glasses?: boolean;
  briefcase?: boolean;
  apron?: boolean;
}

const CHARACTER_PRESETS: Record<string, CharacterPalette> = {
  chef_a: {
    skin: '#F2C9A5',
    skinShadow: '#D9A17A',
    hair: '#4A3224',
    outfit: '#FAF6EE',
    outfitShade: '#D6CCBE',
    pants: '#363842',
    shoes: '#241814',
    accent: '#C4323B',
    hat: 'toque',
  },
  chef_b: {
    skin: '#F7D2B2',
    skinShadow: '#DBA682',
    hair: '#2F2320',
    outfit: '#FAF6EE',
    outfitShade: '#D1C8B8',
    pants: '#40424F',
    shoes: '#241814',
    accent: '#D49B3E',
    hat: 'toque',
  },
  chef_c: {
    skin: '#EBBE96',
    skinShadow: '#CC946E',
    hair: '#8A8682',
    outfit: '#F5EFE6',
    outfitShade: '#CFC5B6',
    pants: '#2C2E36',
    shoes: '#1E1412',
    accent: '#2B5B87',
    hat: 'toque',
    glasses: true,
  },
  waiter_f: {
    skin: '#F9D6BC',
    skinShadow: '#DEB08E',
    hair: '#5C3724',
    outfit: '#26242E',
    outfitShade: '#18161E',
    pants: '#26242E',
    shoes: '#1F1612',
    accent: '#B52B37',
    apron: true,
  },
  waiter_m: {
    skin: '#F2C8A5',
    skinShadow: '#D4A07A',
    hair: '#2B2220',
    outfit: '#2E2624',
    outfitShade: '#1C1615',
    pants: '#2B292E',
    shoes: '#1C1412',
    accent: '#B52B37',
    apron: true,
  },
  cust_salaryman: {
    skin: '#EDBF98',
    skinShadow: '#CC966E',
    hair: '#262220',
    outfit: '#3D4454',
    outfitShade: '#2A2F3B',
    pants: '#2D3240',
    shoes: '#1E1815',
    accent: '#B5333A',
    briefcase: true,
  },
  cust_office_f: {
    skin: '#F7D2B4',
    skinShadow: '#D9A782',
    hair: '#4D2F22',
    outfit: '#C96D6B',
    outfitShade: '#A14E4D',
    pants: '#3B3438',
    shoes: '#2E1E1B',
    accent: '#F5E4C8',
  },
  cust_blonde_lady: {
    skin: '#FADBC2',
    skinShadow: '#DFB08C',
    hair: '#E8BC54',
    outfit: '#D96EA0',
    outfitShade: '#AD4D7B',
    pants: '#AD4D7B',
    shoes: '#472133',
    accent: '#FFF5E4',
    hat: 'updo',
  },
  cust_couple_m: {
    skin: '#F2C6A0',
    skinShadow: '#D49E76',
    hair: '#543A29',
    outfit: '#3B6E68',
    outfitShade: '#274E4A',
    pants: '#403630',
    shoes: '#291D16',
    accent: '#F2DFC4',
  },
  cust_cool_guy: {
    skin: '#E8B892',
    skinShadow: '#C7906A',
    hair: '#242022',
    outfit: '#2F2C33',
    outfitShade: '#1D1B20',
    pants: '#333C4D',
    shoes: '#1B181A',
    accent: '#D9A648',
    glasses: true,
  },
  cust_student_m: {
    skin: '#F4CCB0',
    skinShadow: '#D9A480',
    hair: '#3B2820',
    outfit: '#3F6EA8',
    outfitShade: '#2A4E7A',
    pants: '#4D4842',
    shoes: '#B83F38',
    accent: '#F5E8CE',
  },
  cust_student_f: {
    skin: '#FAD8BE',
    skinShadow: '#DFB18E',
    hair: '#693B2A',
    outfit: '#E8A842',
    outfitShade: '#BF8128',
    pants: '#3C4D69',
    shoes: '#5C3828',
    accent: '#FFF5E8',
  },
  cust_senior_m: {
    skin: '#E6BA98',
    skinShadow: '#C7926E',
    hair: '#B8B4AE',
    outfit: '#6B5946',
    outfitShade: '#4E3F31',
    pants: '#4A433D',
    shoes: '#29201B',
    accent: '#D4C5AE',
    glasses: true,
  },
  cust_senior_f: {
    skin: '#EDD0B8',
    skinShadow: '#CFA88E',
    hair: '#C7C2BA',
    outfit: '#7A5478',
    outfitShade: '#593A57',
    pants: '#4F3C4E',
    shoes: '#2E1E2B',
    accent: '#F5DFC6',
    hat: 'updo',
  },
  cust_tourist: {
    skin: '#E3B088',
    skinShadow: '#C28A62',
    hair: '#4D3624',
    outfit: '#3B9E85',
    outfitShade: '#277360',
    pants: '#B89B72',
    shoes: '#523B26',
    accent: '#F5D55B',
    hat: 'sunhat',
  },
  cust_wealthy: {
    skin: '#F5D0B4',
    skinShadow: '#D6A482',
    hair: '#524034',
    outfit: '#7A1F33',
    outfitShade: '#541221',
    pants: '#2E262B',
    shoes: '#1D1418',
    accent: '#F5D26B',
    hat: 'beret',
  },
  cust_critic: {
    skin: '#EDD0BA',
    skinShadow: '#CFA386',
    hair: '#C8C4BE',
    outfit: '#8A6746',
    outfitShade: '#63472F',
    pants: '#362D27',
    shoes: '#211813',
    accent: '#F5D56B',
    hat: 'monocle',
    glasses: true,
    briefcase: true,
  },
};

export interface CharacterAtlas {
  atlas: THREE.CanvasTexture;
  getUv(key: string, dir: SpriteDir, pose: SpritePose): { u0: number; v0: number; du: number; dv: number };
}

const CELL_W = 28;
const CELL_H = 36;
const PAD = 2;
const STRIDE_W = CELL_W + PAD * 2;
const STRIDE_H = CELL_H + PAD * 2;
const POSES: SpritePose[] = ['idle', 'walk1', 'walk2', 'carry', 'cook', 'sit'];

function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  pal: CharacterPalette,
  dir: SpriteDir,
  pose: SpritePose
): void {
  const bob = pose === 'walk1' || pose === 'walk2' ? -1 : pose === 'cook' ? -1 : 0;
  const sitDrop = pose === 'sit' ? 4 : 0;
  const cy = oy + bob + sitDrop;

  // Feet / Legs (skip standing legs if sitting)
  if (pose !== 'sit') {
    const lShift = pose === 'walk1' ? -2 : pose === 'walk2' ? 2 : 0;
    const rShift = -lShift;
    ctx.fillStyle = pal.pants;
    ctx.fillRect(ox + 9, oy + 25 + (lShift < 0 ? -1 : 0), 4, 7);
    ctx.fillRect(ox + 15, oy + 25 + (rShift < 0 ? -1 : 0), 4, 7);
    ctx.fillStyle = pal.shoes;
    ctx.fillRect(ox + 8, oy + 31 + (lShift < 0 ? -1 : 0), 5, 3);
    ctx.fillRect(ox + 15, oy + 31 + (rShift < 0 ? -1 : 0), 5, 3);
  } else {
    ctx.fillStyle = pal.pants;
    ctx.fillRect(ox + 8, oy + 27, 12, 4);
  }

  // Torso / Outfit
  ctx.fillStyle = pal.outfit;
  ctx.fillRect(ox + 7, cy + 16, 14, 10);
  // Side shading for warm depth
  ctx.fillStyle = pal.outfitShade;
  ctx.fillRect(ox + 7, cy + 16, 3, 10);
  ctx.fillRect(ox + 18, cy + 16, 3, 10);

  if (pal.apron) {
    // White dress shirt V-neck + waist apron
    ctx.fillStyle = '#FAF6EE';
    ctx.fillRect(ox + 11, cy + 16, 6, 4);
    ctx.fillRect(ox + 8, cy + 21, 12, 5);
  }
  if (pal.accent && dir === 'front') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(ox + 12, cy + 17, 4, 2);
  }

  // Arms
  if (pose === 'carry') {
    ctx.fillStyle = pal.outfit;
    ctx.fillRect(ox + 4, cy + 17, 3, 6);
    ctx.fillRect(ox + 20, cy + 11, 4, 7); // raised tray arm!
    ctx.fillStyle = '#D4DCE6';
    ctx.fillRect(ox + 17, cy + 9, 9, 2); // silver tray!
  } else if (pose === 'cook') {
    ctx.fillStyle = pal.outfit;
    ctx.fillRect(ox + 4, cy + 16, 3, 6);
    ctx.fillRect(ox + 20, cy + 15, 4, 5);
    ctx.fillStyle = '#333640';
    ctx.fillRect(ox + 22, cy + 12, 4, 3); // pan handle / toss!
  } else {
    const armSwing = pose === 'walk1' ? 1 : pose === 'walk2' ? -1 : 0;
    ctx.fillStyle = pal.outfit;
    ctx.fillRect(ox + 4, cy + 17 + armSwing, 3, 7);
    ctx.fillRect(ox + 21, cy + 17 - armSwing, 3, 7);
    ctx.fillStyle = pal.skin;
    ctx.fillRect(ox + 4, cy + 23 + armSwing, 3, 2);
    ctx.fillRect(ox + 21, cy + 23 - armSwing, 3, 2);
  }

  // Briefcase for salaryman / VIP critic
  if (pal.briefcase && pose !== 'sit' && dir === 'front') {
    ctx.fillStyle = '#4A2C1D';
    ctx.fillRect(ox + 2, cy + 24, 5, 5);
    ctx.fillStyle = '#D4A64A';
    ctx.fillRect(ox + 4, cy + 25, 1, 1);
  }

  // Head
  ctx.fillStyle = pal.skin;
  ctx.fillRect(ox + 8, cy + 6, 12, 10);
  ctx.fillStyle = pal.skinShadow;
  ctx.fillRect(ox + 8, cy + 14, 12, 2);

  // Hair / Back View
  ctx.fillStyle = pal.hair;
  if (dir === 'back') {
    ctx.fillRect(ox + 7, cy + 5, 14, 10);
  } else {
    ctx.fillRect(ox + 7, cy + 4, 14, 4);
    ctx.fillRect(ox + 7, cy + 7, 2, 5);
    ctx.fillRect(ox + 19, cy + 7, 2, 5);
    // Expressive eyes
    ctx.fillStyle = '#241814';
    ctx.fillRect(ox + 10, cy + 10, 2, 2);
    ctx.fillRect(ox + 16, cy + 10, 2, 2);
    // Soft blush cheeks
    ctx.fillStyle = 'rgba(224, 108, 108, 0.35)';
    ctx.fillRect(ox + 9, cy + 12, 2, 1);
    ctx.fillRect(ox + 17, cy + 12, 2, 1);

    if (pal.glasses) {
      ctx.fillStyle = pal.hat === 'monocle' ? '#E8C55A' : '#1E1B24';
      ctx.fillRect(ox + 9, cy + 10, 4, 2);
      ctx.fillRect(ox + 15, cy + 10, 4, 2);
      ctx.fillRect(ox + 13, cy + 10, 2, 1);
    }
  }

  // Signature Hats (instant silhouette readability!)
  if (pal.hat === 'toque') {
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(ox + 7, cy + 0, 14, 5);
    ctx.fillRect(ox + 6, cy + 1, 16, 3);
    ctx.fillStyle = '#DDD4C6';
    ctx.fillRect(ox + 8, cy + 4, 12, 2);
    ctx.fillRect(ox + 10, cy + 1, 1, 3);
    ctx.fillRect(ox + 17, cy + 1, 1, 3);
  } else if (pal.hat === 'updo') {
    ctx.fillStyle = pal.hair;
    ctx.fillRect(ox + 9, cy + 0, 10, 5);
    ctx.fillRect(ox + 10, cy - 1, 8, 2);
  } else if (pal.hat === 'sunhat') {
    ctx.fillStyle = '#E8C97E';
    ctx.fillRect(ox + 4, cy + 4, 20, 2);
    ctx.fillRect(ox + 8, cy + 1, 12, 3);
    ctx.fillStyle = '#B83232';
    ctx.fillRect(ox + 8, cy + 3, 12, 1);
  } else if (pal.hat === 'beret') {
    ctx.fillStyle = '#7A1E33';
    ctx.fillRect(ox + 6, cy + 2, 15, 3);
    ctx.fillRect(ox + 9, cy + 1, 10, 2);
  } else if (pal.hat === 'monocle' && dir === 'front') {
    // Golden VIP crown/star glow accent above head!
    ctx.fillStyle = '#F5D56B';
    ctx.fillRect(ox + 13, cy + 0, 2, 3);
    ctx.fillRect(ox + 12, cy + 1, 4, 1);
  }
}

export function buildCharacterAtlas(): CharacterAtlas {
  const keys = Object.keys(CHARACTER_PRESETS);
  const cols = POSES.length * 2; // 6 poses x 2 directions = 12 cols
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
        drawCharacterFrame(ctx, ox, oy, pal, dir, pose);
        applySelectiveOutline(ctx, ox - 1, oy - 1, CELL_W + 2, CELL_H + 2);

        const uv = {
          u0: (ox + 0.3) / atlasW,
          v0: 1 - (oy + CELL_H - 0.3) / atlasH,
          du: (CELL_W - 0.6) / atlasW,
          dv: (CELL_H - 0.6) / atlasH,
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
