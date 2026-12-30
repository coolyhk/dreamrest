import * as THREE from 'three';

export type SpritePose = 'idle' | 'walk1' | 'walk2' | 'carry' | 'carry2' | 'cook' | 'cook2' | 'sit' | 'eat';
export type SpriteDir = 'front' | 'back';

type HairStyle = 'short' | 'parted' | 'bob' | 'long' | 'bun' | 'spiky' | 'elder';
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
    skin: '#F4CEAE', skinShadow: '#D49E78', hair: '#544038',
    outfit: '#FAF7F0', outfitShade: '#D8CFC2', pants: '#323540', shoes: '#221714',
    accent: '#C4323B', hat: 'toque', hairStyle: 'parted', outfitStyle: 'chef', apron: true, mustache: true,
  },
  chef_b: {
    skin: '#F7D5B6', skinShadow: '#D8A380', hair: '#2B201D',
    outfit: '#FAF7F0', outfitShade: '#D4CBC0', pants: '#3C3F4D', shoes: '#221714',
    accent: '#D49B3E', hat: 'toque', hairStyle: 'short', outfitStyle: 'chef', apron: true,
  },
  chef_c: {
    skin: '#ECC19B', skinShadow: '#C8926C', hair: '#3B2C28',
    outfit: '#F7F2E8', outfitShade: '#D0C6B8', pants: '#2A2C36', shoes: '#1E1412',
    accent: '#7A3E99', hat: 'toque', hairStyle: 'short', outfitStyle: 'chef', apron: true,
  },
  chef_pastry: {
    skin: '#FADCC4', skinShadow: '#DDA986', hair: '#E2B44F',
    outfit: '#FFF8EE', outfitShade: '#E0D2BE', pants: '#6E4C3C', shoes: '#462B1E',
    accent: '#E07A8C', hat: 'beret', hairStyle: 'bob', outfitStyle: 'chef', apron: true,
  },
  chef_anna: {
    skin: '#F6D1B4', skinShadow: '#D49E7C', hair: '#693B24',
    outfit: '#FAF7F0', outfitShade: '#D6CCBE', pants: '#2B3830', shoes: '#221714',
    accent: '#2D8A4E', hat: 'toque', hairStyle: 'long', outfitStyle: 'chef', apron: true,
  },
  chef_saucier: {
    skin: '#EDC3A0', skinShadow: '#C9936E', hair: '#2A221E',
    outfit: '#F7F3EA', outfitShade: '#CFC6B8', pants: '#262830', shoes: '#1A1412',
    accent: '#C89B54', hat: 'toque', hairStyle: 'parted', outfitStyle: 'chef', apron: true,
  },
  chef_steak: {
    skin: '#E4B38D', skinShadow: '#C08860', hair: '#4D3322',
    outfit: '#2F2C33', outfitShade: '#1D1B21', pants: '#232128', shoes: '#181412',
    accent: '#D9533B', hat: 'hachimaki', hairStyle: 'spiky', outfitStyle: 'chef', apron: true,
  },
  chef_iga: {
    skin: '#EFC6A3', skinShadow: '#CB9D78', hair: '#30333B',
    outfit: '#F4F2EC', outfitShade: '#CFCBC2', pants: '#212838', shoes: '#181414',
    accent: '#2D4A7A', hat: 'hachimaki', hairStyle: 'short', outfitStyle: 'chef', apron: true,
  },
  chef_mario: {
    skin: '#F2C9A8', skinShadow: '#CE9975', hair: '#D9D5CE',
    outfit: '#FAF7F0', outfitShade: '#D6CCBE', pants: '#3A322E', shoes: '#241A16',
    accent: '#C9382B', hat: 'toque', hairStyle: 'elder', outfitStyle: 'chef', glasses: true, mustache: true, apron: true,
  },
  // --- 9 Distinct Waiters ---
  waiter_sakura: {
    skin: '#FAD9C0', skinShadow: '#DCAB8A', hair: '#543322',
    outfit: '#26242E', outfitShade: '#17151D', pants: '#26242E', shoes: '#1F1612',
    accent: '#C93E4A', hairStyle: 'bob', outfitStyle: 'waiter', apron: true,
  },
  waiter_satomi: {
    skin: '#F6D4BA', skinShadow: '#D5A586', hair: '#262226',
    outfit: '#2E2B33', outfitShade: '#1C1A20', pants: '#2E2B33', shoes: '#1C1412',
    accent: '#6EA8DC', hairStyle: 'long', outfitStyle: 'waiter', apron: true, glasses: true,
  },
  waiter_ajian: {
    skin: '#F2C9A8', skinShadow: '#D29C78', hair: '#B08242',
    outfit: '#2E2624', outfitShade: '#1B1615', pants: '#2B292E', shoes: '#1C1412',
    accent: '#D4A64A', hairStyle: 'spiky', outfitStyle: 'waiter', apron: true,
  },
  waiter_bruno: {
    skin: '#E9BB96', skinShadow: '#C58E68', hair: '#5C3A24',
    outfit: '#3D2426', outfitShade: '#261416', pants: '#262428', shoes: '#1C1412',
    accent: '#FAF6EE', hairStyle: 'parted', outfitStyle: 'waiter', apron: true, mustache: true,
  },
  waiter_chihiro: {
    skin: '#FBDCC6', skinShadow: '#DDB08E', hair: '#221E24',
    outfit: '#2B2230', outfitShade: '#1A141E', pants: '#2B2230', shoes: '#1A121A',
    accent: '#F5DDA4', hat: 'updo', hairStyle: 'bun', outfitStyle: 'waiter', apron: true,
  },
  waiter_salvatore: {
    skin: '#F5D0B4', skinShadow: '#D4A282', hair: '#282424',
    outfit: '#24303D', outfitShade: '#17202A', pants: '#202630', shoes: '#181414',
    accent: '#B52B37', hairStyle: 'parted', outfitStyle: 'waiter', apron: true, glasses: true,
  },
  waiter_serina: {
    skin: '#FADAC2', skinShadow: '#DCAC8C', hair: '#7A4B2E',
    outfit: '#631D2E', outfitShade: '#3F121D', pants: '#262228', shoes: '#1C1414',
    accent: '#F5D56B', hairStyle: 'long', outfitStyle: 'waiter', apron: true,
  },
  waiter_f: {
    skin: '#FAD8BF', skinShadow: '#DCAC8B', hair: '#5C3724',
    outfit: '#26242E', outfitShade: '#18161E', pants: '#26242E', shoes: '#1F1612',
    accent: '#B52B37', hairStyle: 'bob', outfitStyle: 'waiter', apron: true,
  },
  waiter_m: {
    skin: '#F2C9A6', skinShadow: '#D29E78', hair: '#2B2220',
    outfit: '#2E2624', outfitShade: '#1C1615', pants: '#2B292E', shoes: '#1C1412',
    accent: '#B52B37', hairStyle: 'short', outfitStyle: 'waiter', apron: true,
  },
  // --- 21 Distinct Customers ---
  cust_salaryman: {
    skin: '#EEC29C', skinShadow: '#CA946E', hair: '#262220',
    outfit: '#3D4658', outfitShade: '#282F3D', pants: '#2D3342', shoes: '#1E1815',
    accent: '#C4383E', hairStyle: 'parted', outfitStyle: 'suit', briefcase: true,
  },
  cust_salaryman_tan: {
    skin: '#F2C7A4', skinShadow: '#CF9A76', hair: '#3B2B22',
    outfit: '#8A7358', outfitShade: '#624F3B', pants: '#4A3D30', shoes: '#261C15',
    accent: '#2B5B87', hairStyle: 'parted', outfitStyle: 'suit', briefcase: true, glasses: true,
  },
  cust_office_f: {
    skin: '#F8D4B8', skinShadow: '#D7A582', hair: '#4D2F22',
    outfit: '#C96D6B', outfitShade: '#9E4C4B', pants: '#3A3338', shoes: '#2E1E1B',
    accent: '#F5E4C8', hairStyle: 'long', outfitStyle: 'dress',
  },
  cust_office_teal: {
    skin: '#F5D0B4', skinShadow: '#D4A280', hair: '#242024',
    outfit: '#387A7C', outfitShade: '#235456', pants: '#2D333B', shoes: '#1F1B1E',
    accent: '#FAF6EE', hairStyle: 'bob', outfitStyle: 'dress', glasses: true,
  },
  cust_blonde_lady: {
    skin: '#FBDEC6', skinShadow: '#DCAE8B', hair: '#E5B852',
    outfit: '#D96EA0', outfitShade: '#A94B79', pants: '#A94B79', shoes: '#472133',
    accent: '#FFF5E4', hat: 'updo', hairStyle: 'bun', outfitStyle: 'dress',
  },
  cust_couple_m: {
    skin: '#F2C8A2', skinShadow: '#D29C76', hair: '#543A29',
    outfit: '#3B6E68', outfitShade: '#254C48', pants: '#403630', shoes: '#291D16',
    accent: '#F2DFC4', hairStyle: 'short', outfitStyle: 'casual',
  },
  cust_couple_f_red: {
    skin: '#FADBC2', skinShadow: '#DCAE8B', hair: '#6E3224',
    outfit: '#BA3640', outfitShade: '#872129', pants: '#872129', shoes: '#361418',
    accent: '#F5DDA4', hat: 'beret', hairStyle: 'long', outfitStyle: 'dress',
  },
  cust_cool_guy: {
    skin: '#E9BA94', skinShadow: '#C58E68', hair: '#242022',
    outfit: '#2F2C35', outfitShade: '#1D1B22', pants: '#333C4D', shoes: '#1B181A',
    accent: '#D9A648', hairStyle: 'spiky', outfitStyle: 'casual', glasses: true,
  },
  cust_student_m: {
    skin: '#F4CEB2', skinShadow: '#D7A27E', hair: '#3B2820',
    outfit: '#3F6EA8', outfitShade: '#284C78', pants: '#4D4842', shoes: '#B83F38',
    accent: '#F5E8CE', hairStyle: 'spiky', outfitStyle: 'casual',
  },
  cust_student_cap: {
    skin: '#EEC19C', skinShadow: '#CA9670', hair: '#2B221E',
    outfit: '#3D8C5C', outfitShade: '#26613E', pants: '#384254', shoes: '#EAE2D5',
    accent: '#F5D55B', hat: 'sunhat', hairStyle: 'short', outfitStyle: 'casual',
  },
  cust_student_hoodie: {
    skin: '#FAD8BE', skinShadow: '#DCAD8C', hair: '#A64D34',
    outfit: '#D97B38', outfitShade: '#AB5820', pants: '#363C4D', shoes: '#2B2624',
    accent: '#FFF5E8', hairStyle: 'bob', outfitStyle: 'casual',
  },
  cust_student_f: {
    skin: '#FADAC0', skinShadow: '#DDAF8C', hair: '#693B2A',
    outfit: '#E8A842', outfitShade: '#BC7F26', pants: '#3C4D69', shoes: '#5C3828',
    accent: '#FFF5E8', hairStyle: 'long', outfitStyle: 'dress',
  },
  cust_family_dad: {
    skin: '#EBBC96', skinShadow: '#C7906A', hair: '#453429',
    outfit: '#4E6B8A', outfitShade: '#324961', pants: '#5E5346', shoes: '#36261B',
    accent: '#E8D5B8', hairStyle: 'parted', outfitStyle: 'casual', mustache: true,
  },
  cust_family_mom: {
    skin: '#F7D4B8', skinShadow: '#D7A684', hair: '#5E3828',
    outfit: '#D98C6C', outfitShade: '#AE664A', pants: '#59423B', shoes: '#3B2822',
    accent: '#FFF5E8', hairStyle: 'bob', outfitStyle: 'dress',
  },
  cust_senior_m: {
    skin: '#E8BC9A', skinShadow: '#C5906C', hair: '#C2BEB8',
    outfit: '#6E5B47', outfitShade: '#4E3F30', pants: '#4A433D', shoes: '#29201B',
    accent: '#D4C5AE', hairStyle: 'elder', outfitStyle: 'suit', glasses: true, mustache: true,
  },
  cust_senior_m2: {
    skin: '#EEC4A4', skinShadow: '#CA9E7C', hair: '#DCD8D1',
    outfit: '#475948', outfitShade: '#2F3D30', pants: '#3E3A36', shoes: '#241D18',
    accent: '#C99A49', hairStyle: 'elder', outfitStyle: 'suit',
  },
  cust_senior_f: {
    skin: '#F0D2BA', skinShadow: '#CDA68C', hair: '#CEC9C1',
    outfit: '#7A5478', outfitShade: '#573855', pants: '#4F3C4E', shoes: '#2E1E2B',
    accent: '#F5DFC6', hat: 'updo', hairStyle: 'bun', outfitStyle: 'dress',
  },
  cust_tourist: {
    skin: '#E5B28A', skinShadow: '#C08860', hair: '#4D3624',
    outfit: '#3B9E85', outfitShade: '#26715E', pants: '#B89B72', shoes: '#523B26',
    accent: '#F5D55B', hat: 'sunhat', hairStyle: 'short', outfitStyle: 'casual',
  },
  cust_artist: {
    skin: '#F6D2B8', skinShadow: '#D4A282', hair: '#2B2228',
    outfit: '#ECE5D8', outfitShade: '#424754', pants: '#2B2930', shoes: '#1E1818',
    accent: '#C9343B', hat: 'beret', hairStyle: 'bob', outfitStyle: 'casual',
  },
  cust_wealthy: {
    skin: '#F6D2B6', skinShadow: '#D4A280', hair: '#524034',
    outfit: '#7A1F33', outfitShade: '#521120', pants: '#2E262B', shoes: '#1D1418',
    accent: '#F5D26B', hat: 'beret', hairStyle: 'long', outfitStyle: 'dress',
  },
  cust_critic: {
    skin: '#F0D2BC', skinShadow: '#CCA184', hair: '#C8C4BE',
    outfit: '#96724D', outfitShade: '#6B4E32', pants: '#362D27', shoes: '#211813',
    accent: '#F5D56B', hat: 'fedora', hairStyle: 'elder', outfitStyle: 'trench', glasses: true, briefcase: true, mustache: true,
  },
};

export interface CharacterAtlas {
  atlas: THREE.CanvasTexture;
  getUv(key: string, dir: SpriteDir, pose: SpritePose): { u0: number; v0: number; du: number; dv: number };
}

const CELL_W = 60;
const CELL_H = 80;
const PAD = 2;
const STRIDE_W = CELL_W + PAD * 2;
const STRIDE_H = CELL_H + PAD * 2;
const POSES: SpritePose[] = ['idle', 'walk1', 'walk2', 'carry', 'carry2', 'cook', 'cook2', 'sit', 'eat'];

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  fill: string,
  outline = '#231612'
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 2.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  pal: CharacterPalette,
  dir: SpriteDir,
  pose: SpritePose
): void {
  const cx = ox + CELL_W / 2; // 30
  const isSit = pose === 'sit' || pose === 'eat';
  const isWalk = pose === 'walk1' || pose === 'walk2' || pose === 'carry' || pose === 'carry2';
  const stepSign = pose === 'walk1' || pose === 'carry' ? 1 : pose === 'walk2' || pose === 'carry2' ? -1 : 0;
  const bob =
    pose === 'walk1' || pose === 'walk2' || pose === 'carry' || pose === 'carry2'
      ? -1.8
      : pose === 'cook'
        ? -1.2
        : pose === 'cook2'
          ? -2.5
          : pose === 'eat'
            ? 0.8
            : 0;
  const sitDrop = isSit ? 8 : 0;
  const baseY = oy + bob + sitDrop;
  const outline = '#241612';
  const style = pal.outfitStyle ?? 'casual';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // === 1. LEGS & SHOES ===
  if (!isSit) {
    const lFootX = cx - 5.2 - stepSign * 3.8;
    const rFootX = cx + 5.2 + stepSign * 3.8;
    const lFootY = oy + 74.5 - (stepSign > 0 ? 2.5 : 0);
    const rFootY = oy + 74.5 - (stepSign < 0 ? 2.5 : 0);

    // Legs
    drawLimb(ctx, cx - 4.8, baseY + 53, lFootX, lFootY - 2, 6.2, pal.pants, outline);
    drawLimb(ctx, cx + 4.8, baseY + 53, rFootX, rFootY - 2, 6.2, pal.pants, outline);

    // Subtle knee highlight
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.ellipse(cx - 5 - stepSign * 1.5, baseY + 62, 1.8, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 5 + stepSign * 1.5, baseY + 62, 1.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Polished shoes
    for (const [fx, fy] of [
      [lFootX, lFootY],
      [rFootX, rFootY],
    ]) {
      ctx.fillStyle = pal.shoes;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(fx + (dir === 'front' ? 0.8 : -0.8), fy, 4.6, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(fx, fy - 0.9, 2.1, 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Seated knees bent forward & shoes tucked neatly
    ctx.fillStyle = pal.pants;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    roundedRect(ctx, cx - 10.5, oy + 61, 21, 9.5, 4);
    ctx.fill();
    ctx.stroke();
    // Subtle legs dangling slightly below chair edge
    ctx.fillStyle = pal.shoes;
    ctx.beginPath();
    ctx.ellipse(cx - 5.5, oy + 71.5, 3.8, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 5.5, oy + 71.5, 3.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // === 2. BACK ARM (behind torso when appropriate) ===
  const armSwing = isWalk ? stepSign * 4.5 : 0;

  if (pose === 'carry' || pose === 'carry2') {
    // Left arm gracefully poised at side
    drawLimb(ctx, cx - 10.5, baseY + 37, cx - 13.5, baseY + 49 + armSwing * 0.4, 5.2, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx - 13.5, baseY + 50 + armSwing * 0.4, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose === 'cook' || pose === 'cook2') {
    const toss = pose === 'cook2' ? -4.5 : 0;
    drawLimb(ctx, cx - 10.5, baseY + 37, cx - 14.5, baseY + 46 + toss * 0.3, 5.4, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(cx - 14.5, baseY + 47 + toss * 0.3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (isSit) {
    // Seated relaxed left arm
    drawLimb(ctx, cx - 10.5, baseY + 37, cx - 11.5, baseY + 49, 5.0, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(cx - 11.2, baseY + 50, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Standard swinging left arm
    drawLimb(ctx, cx - 10.5, baseY + 37, cx - 13.8, baseY + 50 + armSwing, 5.2, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx - 13.8, baseY + 51.5 + armSwing, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Briefcase in left hand for salaryman / VIP critic
    if (pal.briefcase) {
      const bx = cx - 18.5;
      const by = baseY + 51 + armSwing;
      ctx.fillStyle = '#4E2E1D';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.3;
      roundedRect(ctx, bx, by, 10, 8.5, 1.8);
      ctx.fill();
      ctx.stroke();
      // Leather strap & brass clasp
      ctx.fillStyle = '#331C11';
      ctx.fillRect(bx + 1, by + 2.8, 8, 1.2);
      ctx.fillStyle = '#E6BC5A';
      ctx.fillRect(bx + 4.1, by + 2.6, 1.8, 1.8);
    }
  }

  // === 3. TAILORED TORSO & OUTFIT ===
  const torsoGrad = ctx.createLinearGradient(cx - 11, baseY + 33, cx + 11, baseY + 55);
  torsoGrad.addColorStop(0, pal.outfit);
  torsoGrad.addColorStop(0.68, pal.outfit);
  torsoGrad.addColorStop(1, pal.outfitShade);

  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (style === 'dress') {
    // Contoured A-line tailored dress/skirt
    ctx.moveTo(cx - 9.5, baseY + 35);
    ctx.quadraticCurveTo(cx, baseY + 32.5, cx + 9.5, baseY + 35);
    ctx.lineTo(cx + 12.8, baseY + 58.5);
    ctx.quadraticCurveTo(cx, baseY + 61.5, cx - 12.8, baseY + 58.5);
    ctx.closePath();
  } else if (style === 'trench') {
    // Distinguished long coat silhouette
    ctx.moveTo(cx - 10.5, baseY + 35);
    ctx.quadraticCurveTo(cx, baseY + 32.5, cx + 10.5, baseY + 35);
    ctx.lineTo(cx + 12, baseY + 61);
    ctx.quadraticCurveTo(cx, baseY + 62.5, cx - 12, baseY + 61);
    ctx.closePath();
  } else {
    // Tailored jacket / vest / tunic torso
    roundedRect(ctx, cx - 10.5, baseY + 33.5, 21, 22.5, 5.5);
  }
  ctx.fill();
  ctx.stroke();

  // Subtle fabric fold / left rim highlight
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundedRect(ctx, cx - 8.5, baseY + 35.5, 4.5, 17, 2);
  ctx.fill();

  // Outfit-specific Front Details
  if (dir === 'front') {
    if (style === 'chef') {
      // Double-breasted chef coat diagonal lapel + pearl buttons + neckerchief
      ctx.strokeStyle = 'rgba(65, 55, 48, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 3.5, baseY + 35);
      ctx.lineTo(cx - 3.5, baseY + 51);
      ctx.moveTo(cx + 3.5, baseY + 35);
      ctx.lineTo(cx + 3.5, baseY + 51);
      ctx.stroke();

      ctx.fillStyle = '#524944';
      for (const by of [40, 44.5, 49]) {
        ctx.beginPath();
        ctx.arc(cx - 3.2, baseY + by, 1.05, 0, Math.PI * 2);
        ctx.arc(cx + 3.2, baseY + by, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
      // Chef neckerchief scarf
      if (pal.accent) {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(cx - 5.5, baseY + 34);
        ctx.lineTo(cx + 5.5, baseY + 34);
        ctx.lineTo(cx, baseY + 39.5);
        ctx.closePath();
        ctx.fill();
      }
      // Crisp lower chef waist apron
      if (pal.apron) {
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = 'rgba(36,22,18,0.45)';
        ctx.lineWidth = 1.0;
        roundedRect(ctx, cx - 9, baseY + 50, 18, 9.5, 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'waiter') {
      // Crisp white shirt V-front inside waistcoat
      ctx.fillStyle = '#FAF7F0';
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, baseY + 34);
      ctx.lineTo(cx + 5.5, baseY + 34);
      ctx.lineTo(cx, baseY + 45);
      ctx.closePath();
      ctx.fill();
      // Neat bowtie
      if (pal.accent) {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(cx - 4.2, baseY + 34.8);
        ctx.lineTo(cx, baseY + 36.8);
        ctx.lineTo(cx - 4.2, baseY + 38.6);
        ctx.moveTo(cx + 4.2, baseY + 34.8);
        ctx.lineTo(cx, baseY + 36.8);
        ctx.lineTo(cx + 4.2, baseY + 38.6);
        ctx.fill();
      }
      // Brass vest buttons
      ctx.fillStyle = '#E5BE63';
      for (const by of [44.5, 48]) {
        ctx.beginPath();
        ctx.arc(cx, baseY + by, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Full-length Parisian bistro white waist apron
      ctx.fillStyle = '#FAF7F0';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      roundedRect(ctx, cx - 9.2, baseY + 49, 18.4, 12.5, 2);
      ctx.fill();
      ctx.stroke();
      // Subtle apron center seam
      ctx.strokeStyle = 'rgba(120,108,95,0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx - 9, baseY + 50.5);
      ctx.lineTo(cx + 9, baseY + 50.5);
      ctx.stroke();
    } else if (style === 'suit' || style === 'trench') {
      // Dress shirt V-neck + tailored tie
      ctx.fillStyle = '#FAF7F0';
      ctx.beginPath();
      ctx.moveTo(cx - 4.5, baseY + 34);
      ctx.lineTo(cx + 4.5, baseY + 34);
      ctx.lineTo(cx, baseY + 45.5);
      ctx.closePath();
      ctx.fill();
      if (pal.accent) {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(cx - 1.6, baseY + 35);
        ctx.lineTo(cx + 1.6, baseY + 35);
        ctx.lineTo(cx + 1.9, baseY + 45);
        ctx.lineTo(cx, baseY + 47.5);
        ctx.lineTo(cx - 1.9, baseY + 45);
        ctx.closePath();
        ctx.fill();
      }
      // Belted trenchcoat buckle for Mystery Critic
      if (style === 'trench') {
        ctx.fillStyle = pal.outfitShade;
        ctx.fillRect(cx - 10, baseY + 48.5, 20, 2.8);
        ctx.fillStyle = '#F0C95A';
        ctx.fillRect(cx - 2.2, baseY + 48.2, 4.4, 3.4);
      }
    } else if (style === 'dress') {
      // Elegant neckline collar / ribbon waist sash
      if (pal.accent) {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 35.5, 5.2, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - 9.8, baseY + 47.5, 19.6, 2.4);
      }
    } else {
      // Casual collar / subtle cardigan or hoodie front
      if (pal.accent) {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(cx - 4.8, baseY + 34);
        ctx.lineTo(cx + 4.8, baseY + 34);
        ctx.lineTo(cx, baseY + 40);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (pal.apron) {
    // Back view apron tie bow!
    ctx.fillStyle = '#FAF7F0';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.0;
    ctx.fillRect(cx - 9, baseY + 49, 18, 2.6);
    ctx.beginPath();
    ctx.ellipse(cx - 2.4, baseY + 51.5, 2.6, 1.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + 2.4, baseY + 51.5, 2.6, 1.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // === 4. FRONT / ACTION RIGHT ARM ===
  if (pose === 'carry' || pose === 'carry2') {
    const trayBob = pose === 'carry2' ? -1.8 : 0.4;
    // Raised waiter arm holding gleaming silver serving tray aloft!
    drawLimb(ctx, cx + 10.2, baseY + 37, cx + 16.5, baseY + 33 + trayBob, 5.2, pal.outfit, outline);
    drawLimb(ctx, cx + 16.5, baseY + 33 + trayBob, cx + 16.5, baseY + 25.5 + trayBob, 4.6, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx + 16.5, baseY + 24.5 + trayBob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Silver tray + shining cloche dome
    ctx.fillStyle = '#DCE4EE';
    ctx.strokeStyle = '#333B46';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(cx + 16.5, baseY + 23 + trayBob, 10.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dome cloche highlight
    const clocheGrad = ctx.createLinearGradient(cx + 10, baseY + 15 + trayBob, cx + 22, baseY + 23 + trayBob);
    clocheGrad.addColorStop(0, '#FFFFFF');
    clocheGrad.addColorStop(0.5, '#C6D2E0');
    clocheGrad.addColorStop(1, '#8C99AA');
    ctx.fillStyle = clocheGrad;
    ctx.beginPath();
    ctx.arc(cx + 16.5, baseY + 22.5 + trayBob, 6.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8C05A';
    ctx.beginPath();
    ctx.arc(cx + 16.5, baseY + 15.2 + trayBob, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === 'cook' || pose === 'cook2') {
    const toss = pose === 'cook2' ? -5.5 : 0;
    // Chef right arm tossing copper/iron sauté skillet with golden flame sizzle!
    drawLimb(ctx, cx + 10.2, baseY + 37, cx + 17, baseY + 41 + toss, 5.2, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx + 17.8, baseY + 41 + toss, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Skillet handle & pan
    ctx.strokeStyle = '#2B2E36';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + 18, baseY + 40.5 + toss);
    ctx.lineTo(cx + 24, baseY + 38.5 + toss);
    ctx.stroke();
    ctx.fillStyle = '#383B44';
    ctx.strokeStyle = '#181A20';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx + 24.5, baseY + 38 + toss, 5.2, 2.4, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden gourmet sauté sizzle sparks in cook2!
    if (pose === 'cook2') {
      ctx.fillStyle = '#FFBA4A';
      ctx.beginPath();
      ctx.arc(cx + 23.5, baseY + 32.5 + toss, 2.0, 0, Math.PI * 2);
      ctx.arc(cx + 26.2, baseY + 34.2 + toss, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pose === 'eat') {
    // Seated customer raising fork/utensil joyfully toward mouth!
    drawLimb(ctx, cx + 10.2, baseY + 37, cx + 12.2, baseY + 44, 4.8, pal.outfit, outline);
    drawLimb(ctx, cx + 12.2, baseY + 44, cx + 7.2, baseY + 34, 4.4, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx + 6.5, baseY + 33, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Gleaming silver fork / chopsticks
    ctx.strokeStyle = '#E2E9F2';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + 5.8, baseY + 33);
    ctx.lineTo(cx + 2.2, baseY + 29.2);
    ctx.stroke();
  } else if (pose === 'sit') {
    drawLimb(ctx, cx + 10.2, baseY + 37, cx + 11.2, baseY + 49, 5.0, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(cx + 11.0, baseY + 50, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawLimb(ctx, cx + 10.2, baseY + 37, cx + 13.8, baseY + 50 - armSwing, 5.2, pal.outfit, outline);
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx + 13.8, baseY + 51.5 - armSwing, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // === 5. NECK & SCULPTED HEAD ===
  // Neck
  ctx.fillStyle = pal.skinShadow;
  ctx.fillRect(cx - 3.2, baseY + 29.5, 6.4, 5.2);

  // Long hair behind head (for long hairstyles)
  const hStyle = pal.hairStyle ?? 'short';
  if (hStyle === 'long') {
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    roundedRect(ctx, cx - 12.2, baseY + 18, 24.4, 22, 7);
    ctx.fill();
    ctx.stroke();
  }

  // Ears
  ctx.fillStyle = pal.skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx - 10.5, baseY + 22.8, 2.4, 0, Math.PI * 2);
  ctx.arc(cx + 10.5, baseY + 22.8, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head oval with warm skin gradient
  const headGrad = ctx.createRadialGradient(cx - 3, baseY + 18, 2, cx, baseY + 22, 13);
  headGrad.addColorStop(0, pal.skin);
  headGrad.addColorStop(0.75, pal.skin);
  headGrad.addColorStop(1, pal.skinShadow);
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 21.5, 10.6, 11.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // === 6. EXPRESSIVE FACE OR BACK HAIR ===
  if (dir === 'back') {
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 20.5, 11.4, 11.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hair shine arc on back of head
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, baseY + 19, 7.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Soft rosy cheeks
    ctx.fillStyle = 'rgba(232, 112, 112, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx - 5.6, baseY + 25.2, 2.4, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 5.6, baseY + 25.2, 2.4, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive detailed eyes (sclera + iris + catchlight!)
    for (const ex of [-4.0, 4.0]) {
      if (pose === 'eat') {
        // Happy smiling closed crescent eyes while enjoying food!
        ctx.strokeStyle = '#241612';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(cx + ex, baseY + 22.8, 2.1, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(cx + ex, baseY + 22.4, 2.2, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#221714';
        ctx.beginPath();
        ctx.arc(cx + ex, baseY + 22.5, 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx + ex - 0.55, baseY + 21.8, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle eyebrows
      ctx.strokeStyle = pal.hair;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx + ex - 2.1, baseY + 19.3);
      ctx.lineTo(cx + ex + 2.1, baseY + 19.3);
      ctx.stroke();
    }

    // Subtle nose shadow + warm smile (or mustache)
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.arc(cx, baseY + 24.4, 0.9, 0, Math.PI * 2);
    ctx.fill();

    if (pal.mustache) {
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.ellipse(cx - 2.2, baseY + 26.6, 2.6, 1.25, -0.15, 0, Math.PI * 2);
      ctx.ellipse(cx + 2.2, baseY + 26.6, 2.6, 1.25, 0.15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8C4B42';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      if (pose === 'eat') {
        ctx.fillStyle = '#B84A4A';
        ctx.arc(cx, baseY + 26.8, 1.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.arc(cx, baseY + 25.8, 2.3, 0.25, Math.PI - 0.25);
        ctx.stroke();
      }
    }

    // Glasses / Golden Monocle
    if (pal.glasses) {
      ctx.strokeStyle = pal.hat === 'fedora' || pal.hat === 'monocle' ? '#E5BE52' : '#24222C';
      ctx.lineWidth = 1.35;
      ctx.fillStyle = 'rgba(220, 244, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(cx - 4.0, baseY + 22.4, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 4.0, baseY + 22.4, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 1.1, baseY + 22.2);
      ctx.lineTo(cx + 1.1, baseY + 22.2);
      ctx.stroke();
    }

    // Sculpted Front Hair / Bangs
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, baseY + 18.8, 11.2, Math.PI * 0.96, Math.PI * 2.04);
    if (hStyle === 'bob') {
      ctx.lineTo(cx + 11.8, baseY + 28.5);
      ctx.lineTo(cx + 8.6, baseY + 27.5);
      ctx.lineTo(cx + 8.2, baseY + 17.8);
      ctx.quadraticCurveTo(cx, baseY + 16.2, cx - 8.2, baseY + 17.8);
      ctx.lineTo(cx - 8.6, baseY + 27.5);
      ctx.lineTo(cx - 11.8, baseY + 28.5);
    } else if (hStyle === 'spiky') {
      ctx.lineTo(cx + 10.8, baseY + 20.5);
      ctx.lineTo(cx + 7.2, baseY + 16.2);
      ctx.lineTo(cx + 3.2, baseY + 19.2);
      ctx.lineTo(cx, baseY + 15.2);
      ctx.lineTo(cx - 4.2, baseY + 19.0);
      ctx.lineTo(cx - 8.0, baseY + 16.5);
      ctx.lineTo(cx - 10.8, baseY + 20.5);
    } else {
      ctx.lineTo(cx + 10.6, baseY + 21.5);
      ctx.quadraticCurveTo(cx + 5.5, baseY + 15.2, cx - 1.5, baseY + 17.2);
      ctx.quadraticCurveTo(cx - 6.8, baseY + 16.2, cx - 10.6, baseY + 21.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle hair sheen highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx - 1, baseY + 17.5, 7.2, Math.PI * 1.18, Math.PI * 1.72);
    ctx.stroke();
  }

  // === 7. SIGNATURE HATS & HEADWEAR ===
  if (pal.hat === 'toque') {
    // Classic pleated tall French chef toque!
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    // Puffy top clouds
    ctx.beginPath();
    ctx.arc(cx - 5.5, baseY + 7.2, 5.2, 0, Math.PI * 2);
    ctx.arc(cx, baseY + 5.5, 6.2, 0, Math.PI * 2);
    ctx.arc(cx + 5.5, baseY + 7.2, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pleated hat band
    ctx.fillStyle = '#F6F0E4';
    roundedRect(ctx, cx - 9.8, baseY + 8.5, 19.6, 6.2, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(130, 118, 102, 0.42)';
    ctx.lineWidth = 1.0;
    for (const px of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(cx + px, baseY + 5.8);
      ctx.lineTo(cx + px, baseY + 13.5);
      ctx.stroke();
    }
  } else if (pal.hat === 'hachimaki') {
    // Crisp Japanese sushi/teppan chef headband!
    ctx.fillStyle = '#FAF7F0';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    roundedRect(ctx, cx - 11.4, baseY + 13.5, 22.8, 3.6, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.accent ?? '#C9343B';
    ctx.fillRect(cx - 10.5, baseY + 14.7, 21, 1.2);
  } else if (pal.hat === 'updo') {
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, baseY + 8.2, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden hair ornament pin
    ctx.fillStyle = '#F2CA66';
    ctx.beginPath();
    ctx.arc(cx + 3.2, baseY + 9.2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (pal.hat === 'beret') {
    ctx.fillStyle = '#7A1E33';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx + 1.2, baseY + 10.5, 11.8, 4.8, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#571222';
    ctx.fillRect(cx + 0.5, baseY + 5.2, 1.8, 2.2);
  } else if (pal.hat === 'sunhat') {
    ctx.fillStyle = '#E8C97E';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 13.5, 15.5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, baseY + 12.8, 9.2, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B83232';
    ctx.fillRect(cx - 9.0, baseY + 11.4, 18.0, 2.2);
  } else if (pal.hat === 'fedora') {
    // Classic gourmet critic camel/charcoal fedora with golden ribbon!
    ctx.fillStyle = '#4B3A2C';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 13.2, 14.5, 3.0, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, cx - 8.8, baseY + 5.5, 17.6, 8.2, 3.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2CA5A';
    ctx.fillRect(cx - 8.6, baseY + 10.6, 17.2, 2.2);
  }

  ctx.restore();
}

export function buildCharacterAtlas(): CharacterAtlas {
  const keys = Object.keys(CHARACTER_PRESETS);
  const cols = POSES.length * 2; // 9 poses x 2 directions = 18 cols
  const rows = keys.length;
  const atlasW = cols * STRIDE_W;
  const atlasH = rows * STRIDE_H;

  const canvas = document.createElement('canvas');
  canvas.width = atlasW;
  canvas.height = atlasH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;

  const lookup = new Map<string, { u0: number; v0: number; du: number; dv: number }>();

  keys.forEach((key, rowIdx) => {
    const pal = CHARACTER_PRESETS[key];
    (['front', 'back'] as SpriteDir[]).forEach((dir, dirIdx) => {
      POSES.forEach((pose, poseIdx) => {
        const colIdx = dirIdx * POSES.length + poseIdx;
        const ox = colIdx * STRIDE_W + PAD;
        const oy = rowIdx * STRIDE_H + PAD;
        drawCharacterFrame(ctx, ox, oy, pal, dir, pose);

        const uv = {
          u0: (ox + 0.5) / atlasW,
          v0: 1 - (oy + CELL_H - 0.5) / atlasH,
          du: (CELL_W - 1.0) / atlasW,
          dv: (CELL_H - 1.0) / atlasH,
        };
        lookup.set(`${key}:${dir}:${pose}`, uv);
      });
    });
  });

  const atlas = new THREE.CanvasTexture(canvas);
  atlas.magFilter = THREE.LinearFilter;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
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
