import * as THREE from 'three';
import { PALETTE, seededRand } from '../palette';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  wrap = true,
  pixelated = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
  } else {
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
  }
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function gray(v: number): string {
  const c = Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${c},${c},${c})`;
}

export function createFloorChecker(repeatX = 7, repeatY = 6): PbrTextureSet {
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(101);

  const half = S / 2;
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const dark = (tx + ty) % 2 === 1;
      a.fillStyle = dark ? '#3B2C26' : '#EDE2D0';
      a.fillRect(tx * half, ty * half, half, half);
      r.fillStyle = gray(dark ? 78 : 66);
      r.fillRect(tx * half, ty * half, half, half);
      b.fillStyle = gray(200);
      b.fillRect(tx * half, ty * half, half, half);

      // Subtle marble veins/speckles
      for (let i = 0; i < 24; i++) {
        const px = tx * half + Math.floor(rand() * (half - 4)) + 2;
        const py = ty * half + Math.floor(rand() * (half - 4)) + 2;
        a.fillStyle = dark ? 'rgba(130,98,82,0.22)' : 'rgba(155,134,112,0.20)';
        a.fillRect(px, py, 2 + Math.floor(rand() * 3), 1);
      }

      // Grout seams
      a.strokeStyle = dark ? '#241915' : '#C8B8A2';
      a.lineWidth = 2;
      a.strokeRect(tx * half + 1, ty * half + 1, half - 2, half - 2);
      r.strokeStyle = gray(225);
      r.lineWidth = 2;
      r.strokeRect(tx * half + 1, ty * half + 1, half - 2, half - 2);
      b.strokeStyle = gray(70);
      b.lineWidth = 2;
      b.strokeRect(tx * half + 1, ty * half + 1, half - 2, half - 2);
    }
  }
  return {
    map: toTexture(ac, true, repeatX, repeatY),
    roughnessMap: toTexture(rc, false, repeatX, repeatY),
    bumpMap: toTexture(bc, false, repeatX, repeatY),
  };
}

export function createFloorParquet(repeatX = 7, repeatY = 6): PbrTextureSet {
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(202);
  const planks = ['#7C5133', '#8E5E3C', '#9E6B44', '#70472C'];

  for (let row = 0; row < 8; row++) {
    const py = row * 8;
    const offset = (row % 2) * 16;
    for (let col = -1; col < 3; col++) {
      const px = col * 32 + offset;
      const tone = planks[Math.floor(rand() * planks.length)];
      a.fillStyle = tone;
      a.fillRect(px, py, 32, 8);
      r.fillStyle = gray(100 + Math.floor(rand() * 25));
      r.fillRect(px, py, 32, 8);
      b.fillStyle = gray(185 + Math.floor(rand() * 20));
      b.fillRect(px, py, 32, 8);

      // Wood grain streaks
      for (let g = 0; g < 6; g++) {
        a.fillStyle = g % 2 === 0 ? 'rgba(54,30,16,0.18)' : 'rgba(225,180,128,0.14)';
        a.fillRect(px + Math.floor(rand() * 20), py + 1 + Math.floor(rand() * 6), 8, 1);
      }
      // Plank seams
      a.fillStyle = '#472B19';
      a.fillRect(px, py + 7, 32, 1);
      a.fillRect(px, py, 1, 8);
      r.fillStyle = gray(215);
      r.fillRect(px, py + 7, 32, 1);
      b.fillStyle = gray(65);
      b.fillRect(px, py + 7, 32, 1);
      b.fillRect(px, py, 1, 8);
    }
  }
  return {
    map: toTexture(ac, true, repeatX, repeatY),
    roughnessMap: toTexture(rc, false, repeatX, repeatY),
    bumpMap: toTexture(bc, false, repeatX, repeatY),
  };
}

export function createFloorTerrazzo(repeatX = 7, repeatY = 6): PbrTextureSet {
  // Homage to classic Bistro 2 Paradise slate-warm speckled stone!
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(303);

  a.fillStyle = '#9C948A';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(132);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(190);
  b.fillRect(0, 0, S, S);

  // Subtle tile grid (2x2 per texture)
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      a.fillStyle = (i + j) % 2 === 0 ? '#A59B90' : '#968C81';
      a.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);
    }
  }
  // Terrazzo flecks
  const flecks = ['#D6CEC4', '#6E655B', '#BA9E82', '#C4BBB0', '#59524C'];
  for (let i = 0; i < 160; i++) {
    const px = Math.floor(rand() * S);
    const py = Math.floor(rand() * S);
    a.fillStyle = flecks[Math.floor(rand() * flecks.length)];
    const sz = rand() < 0.75 ? 1 : 2;
    a.fillRect(px, py, sz, sz);
    r.fillStyle = gray(75 + Math.floor(rand() * 40));
    r.fillRect(px, py, sz, sz);
  }
  // Grout
  a.fillStyle = '#6E645B';
  a.fillRect(0, 0, S, 1);
  a.fillRect(0, 32, S, 1);
  a.fillRect(0, 0, 1, S);
  a.fillRect(32, 0, 1, S);
  b.fillStyle = gray(75);
  b.fillRect(0, 0, S, 1);
  b.fillRect(0, 32, S, 1);
  b.fillRect(0, 0, 1, S);
  b.fillRect(32, 0, 1, S);

  return {
    map: toTexture(ac, true, repeatX, repeatY),
    roughnessMap: toTexture(rc, false, repeatX, repeatY),
    bumpMap: toTexture(bc, false, repeatX, repeatY),
  };
}

export function createFloorTatamiHinoki(repeatX = 7, repeatY = 6): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(355);

  // Warm golden-olive woven igusa tatami mats
  a.fillStyle = '#C9BA82';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(172);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(150);
  b.fillRect(0, 0, S, S);

  // Woven rush fibers
  for (let y = 0; y < S; y += 2) {
    a.fillStyle = y % 4 === 0 ? 'rgba(138,125,74,0.22)' : 'rgba(232,222,175,0.22)';
    a.fillRect(0, y, S, 1);
    b.fillStyle = gray(y % 4 === 0 ? 120 : 178);
    b.fillRect(0, y, S, 1);
  }
  for (let i = 0; i < 120; i++) {
    a.fillStyle = 'rgba(120,108,65,0.12)';
    a.fillRect(Math.floor(rand() * S), Math.floor(rand() * S), 6, 1);
  }

  // Dark indigo-brocade tatami borders (heri) dividing 2x2 mats
  a.fillStyle = '#2B3A32';
  a.fillRect(0, 0, S, 5);
  a.fillRect(0, 62, S, 5);
  a.fillRect(0, 0, 5, S);
  a.fillRect(62, 0, 5, S);
  // Subtle gold woven pattern on borders
  a.fillStyle = '#B89448';
  for (let p = 2; p < S; p += 8) {
    a.fillRect(p, 2, 3, 1);
    a.fillRect(p, 64, 3, 1);
    a.fillRect(2, p, 1, 3);
    a.fillRect(64, p, 1, 3);
  }
  b.fillStyle = gray(95);
  b.fillRect(0, 0, S, 5);
  b.fillRect(0, 62, S, 5);
  b.fillRect(0, 0, 5, S);
  b.fillRect(62, 0, 5, S);

  return {
    map: toTexture(ac, true, repeatX, repeatY),
    roughnessMap: toTexture(rc, false, repeatX, repeatY),
    bumpMap: toTexture(bc, false, repeatX, repeatY),
  };
}

export function createStreetCobble(repeatX = 12, repeatY = 3): PbrTextureSet {
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(404);
  const stones = ['#4E4954', '#5C5561', '#69616B', '#46414C', '#585059'];

  a.fillStyle = '#2B262B';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(235);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(40);
  b.fillRect(0, 0, S, S);

  for (let row = 0; row < 4; row++) {
    const oy = row * 16;
    const oxShift = (row % 2) * 8;
    for (let col = -1; col < 5; col++) {
      const ox = col * 16 + oxShift;
      a.fillStyle = stones[Math.floor(rand() * stones.length)];
      a.fillRect(ox + 1, oy + 1, 14, 13);
      // Warm highlight top edge
      a.fillStyle = 'rgba(220,205,190,0.16)';
      a.fillRect(ox + 2, oy + 2, 12, 2);
      // Damp sheen roughness on stone tops
      r.fillStyle = gray(72 + Math.floor(rand() * 45));
      r.fillRect(ox + 2, oy + 2, 12, 11);
      b.fillStyle = gray(185 + Math.floor(rand() * 35));
      b.fillRect(ox + 2, oy + 2, 12, 11);
    }
  }
  return {
    map: toTexture(ac, true, repeatX, repeatY),
    roughnessMap: toTexture(rc, false, repeatX, repeatY),
    bumpMap: toTexture(bc, false, repeatX, repeatY),
  };
}

export function createRedCarpet(repeatX = 11, repeatY = 1): PbrTextureSet {
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(505);

  a.fillStyle = PALETTE.crimson[1];
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(212);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(140);
  b.fillRect(0, 0, S, S);

  // Subtle woven velvet texture
  for (let i = 0; i < 220; i++) {
    const px = Math.floor(rand() * S);
    const py = Math.floor(rand() * S);
    a.fillStyle = rand() < 0.5 ? 'rgba(232,93,96,0.14)' : 'rgba(65,12,22,0.22)';
    a.fillRect(px, py, 2, 1);
  }
  // Gold embroidered runner border top & bottom
  a.fillStyle = PALETTE.crimson[2];
  a.fillRect(0, 4, S, 56);
  a.fillStyle = PALETTE.gold[2];
  a.fillRect(0, 3, S, 3);
  a.fillRect(0, S - 6, S, 3);
  a.fillStyle = PALETTE.gold[3];
  for (let x = 0; x < S; x += 8) {
    a.fillRect(x + 2, 8, 4, 2);
    a.fillRect(x + 2, S - 10, 4, 2);
  }
  r.fillStyle = gray(115);
  r.fillRect(0, 3, S, 3);
  r.fillRect(0, S - 6, S, 3);

  return {
    map: toTexture(ac, true, repeatX, repeatY),
    roughnessMap: toTexture(rc, false, repeatX, repeatY),
    bumpMap: toTexture(bc, false, repeatX, repeatY),
  };
}

export function createWallTexture(
  style: 'brick_walnut' | 'paris_cream' | 'timber_warm' | 'kyoto_shoji',
  repeatX = 4
): PbrTextureSet {
  const W = 128;
  const H = 128;
  const [ac, a] = makeCanvas(W, H);
  const [rc, r] = makeCanvas(W, H);
  const [bc, b] = makeCanvas(W, H);
  const rand = seededRand(
    style === 'brick_walnut' ? 606 : style === 'paris_cream' ? 707 : style === 'kyoto_shoji' ? 818 : 808
  );

  if (style === 'brick_walnut') {
    a.fillStyle = '#3B2823'; // Mortar
    a.fillRect(0, 0, W, H);
    r.fillStyle = gray(225);
    r.fillRect(0, 0, W, H);
    b.fillStyle = gray(60);
    b.fillRect(0, 0, W, H);

    for (let row = 0; row < 12; row++) {
      const y = row * 8;
      const off = (row % 2) * 8;
      for (let col = -1; col < 9; col++) {
        const x = col * 16 + off;
        a.fillStyle = PALETTE.brick[1 + Math.floor(rand() * 2)];
        a.fillRect(x + 1, y + 1, 14, 6);
        if (rand() < 0.35) {
          a.fillStyle = PALETTE.brick[3];
          a.fillRect(x + 2, y + 1, 6, 1);
        }
        r.fillStyle = gray(205 + Math.floor(rand() * 25));
        r.fillRect(x + 1, y + 1, 14, 6);
        b.fillStyle = gray(185 + Math.floor(rand() * 25));
        b.fillRect(x + 1, y + 1, 14, 6);
      }
    }
  } else if (style === 'paris_cream') {
    a.fillStyle = '#E8DAC6';
    a.fillRect(0, 0, W, 92);
    r.fillStyle = gray(212);
    r.fillRect(0, 0, W, 92);
    b.fillStyle = gray(150);
    b.fillRect(0, 0, W, 92);
    for (let x = 0; x < W; x += 8) {
      a.fillStyle = x % 16 === 0 ? 'rgba(201,179,147,0.32)' : 'rgba(255,248,236,0.22)';
      a.fillRect(x, 0, 3, 92);
    }
    a.strokeStyle = '#C9B393';
    a.lineWidth = 2;
    a.strokeRect(10, 14, 44, 60);
    a.strokeRect(74, 14, 44, 60);
    b.strokeStyle = gray(220);
    b.strokeRect(10, 14, 44, 60);
    b.strokeRect(74, 14, 44, 60);
  } else if (style === 'kyoto_shoji') {
    // Authentic Kyoto hinoki wood lattice + warm rice-paper shoji panels!
    a.fillStyle = '#F3EAD4';
    a.fillRect(0, 0, W, 92);
    r.fillStyle = gray(200);
    r.fillRect(0, 0, W, 92);
    b.fillStyle = gray(135);
    b.fillRect(0, 0, W, 92);
    // Washi paper warm glow gradient
    for (let i = 0; i < 90; i++) {
      a.fillStyle = 'rgba(218,196,154,0.16)';
      a.fillRect(Math.floor(rand() * W), Math.floor(rand() * 90), 5, 1);
    }
    // Fine cedar shoji lattice
    a.fillStyle = '#6E462A';
    b.fillStyle = gray(225);
    for (let x = 0; x < W; x += 16) {
      const thick = x % 64 === 0 ? 5 : 2;
      a.fillRect(x, 0, thick, 92);
      b.fillRect(x, 0, thick, 92);
    }
    for (let y = 0; y < 92; y += 18) {
      a.fillRect(0, y, W, 2);
      b.fillRect(0, y, W, 2);
    }
  } else {
    // timber_warm: warm Yōshoku plaster + horizontal timber rails
    a.fillStyle = '#EFE1CE';
    a.fillRect(0, 0, W, 92);
    r.fillStyle = gray(218);
    r.fillRect(0, 0, W, 92);
    b.fillStyle = gray(150);
    b.fillRect(0, 0, W, 92);
    for (let i = 0; i < 120; i++) {
      a.fillStyle = 'rgba(175,148,118,0.12)';
      a.fillRect(Math.floor(rand() * W), Math.floor(rand() * 90), 3, 2);
    }
    for (let x = 0; x < W; x += 64) {
      a.fillStyle = PALETTE.walnut[1];
      a.fillRect(x, 0, 8, 92);
      a.fillStyle = PALETTE.walnut[2];
      a.fillRect(x + 2, 0, 2, 92);
      b.fillStyle = gray(225);
      b.fillRect(x, 0, 8, 92);
    }
  }

  // Lower walnut wainscoting (shared across styles!)
  const wY = 88;
  a.fillStyle = style === 'timber_warm' ? '#5E3926' : PALETTE.walnut[1];
  a.fillRect(0, wY, W, H - wY);
  // Chair rail cap
  a.fillStyle = PALETTE.gold[1];
  a.fillRect(0, wY - 2, W, 3);
  a.fillStyle = PALETTE.walnut[3];
  a.fillRect(0, wY + 1, W, 3);
  r.fillStyle = gray(115);
  r.fillRect(0, wY, W, H - wY);
  b.fillStyle = gray(200);
  b.fillRect(0, wY, W, H - wY);
  for (let px = 6; px < W; px += 30) {
    a.fillStyle = PALETTE.walnut[0];
    a.fillRect(px, wY + 8, 22, 24);
    a.fillStyle = PALETTE.walnut[2];
    a.fillRect(px + 2, wY + 10, 18, 20);
    b.fillStyle = gray(110);
    b.fillRect(px, wY + 8, 22, 24);
    b.fillStyle = gray(215);
    b.fillRect(px + 2, wY + 10, 18, 20);
  }

  return {
    map: toTexture(ac, true, repeatX, 1),
    roughnessMap: toTexture(rc, false, repeatX, 1),
    bumpMap: toTexture(bc, false, repeatX, 1),
  };
}

export function createKitchenSubwayTile(): PbrTextureSet {
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  a.fillStyle = '#C7C1B8';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(220);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(60);
  b.fillRect(0, 0, S, S);

  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 8;
    for (let col = -1; col < 5; col++) {
      a.fillStyle = '#F7F3EC';
      a.fillRect(col * 16 + off + 1, row * 8 + 1, 14, 6);
      r.fillStyle = gray(48);
      r.fillRect(col * 16 + off + 1, row * 8 + 1, 14, 6);
      b.fillStyle = gray(210);
      b.fillRect(col * 16 + off + 1, row * 8 + 1, 14, 6);
    }
  }
  return {
    map: toTexture(ac, true, 3, 1),
    roughnessMap: toTexture(rc, false, 3, 1),
    bumpMap: toTexture(bc, false, 3, 1),
  };
}

export function createTablecloth(style: 'peach' | 'ivory' | 'burgundy'): PbrTextureSet {
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);

  const ramp =
    style === 'peach'
      ? PALETTE.peachCloth
      : style === 'burgundy'
        ? PALETTE.burgundy
        : PALETTE.cream;
  a.fillStyle = ramp[2];
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(208);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(150);
  b.fillRect(0, 0, S, S);

  // Subtle woven linen check & pleats
  for (let y = 0; y < S; y += 8) {
    a.fillStyle = ramp[1];
    a.globalAlpha = 0.22;
    a.fillRect(0, y, S, 2);
  }
  for (let x = 0; x < S; x += 8) {
    a.fillRect(x, 0, 2, S);
    b.fillStyle = gray(175);
    b.fillRect(x, 0, 2, S);
  }
  a.globalAlpha = 1;
  // Border trim
  a.strokeStyle = style === 'burgundy' ? PALETTE.gold[2] : ramp[0];
  a.lineWidth = 3;
  a.strokeRect(2, 2, S - 4, S - 4);

  return {
    map: toTexture(ac, true, 1, 1, false),
    roughnessMap: toTexture(rc, false, 1, 1, false),
    bumpMap: toTexture(bc, false, 1, 1, false),
  };
}

export function createAwningStripe(): PbrTextureSet {
  const S = 64;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);

  for (let x = 0; x < S; x += 16) {
    a.fillStyle = (x / 16) % 2 === 0 ? PALETTE.crimson[1] : PALETTE.cream[3];
    a.fillRect(x, 0, 16, S);
    b.fillStyle = (x / 16) % 2 === 0 ? gray(195) : gray(155);
    b.fillRect(x, 0, 16, S);
  }
  a.fillStyle = PALETTE.gold[2];
  a.fillRect(0, S - 6, S, 3);
  r.fillStyle = gray(215);
  r.fillRect(0, 0, S, S);
  return {
    map: toTexture(ac, true, 3, 1),
    roughnessMap: toTexture(rc, false, 3, 1),
    bumpMap: toTexture(bc, false, 3, 1),
  };
}

export function createLeadedWindow(): PbrTextureSet {
  const W = 64;
  const H = 96;
  const [ac, a] = makeCanvas(W, H);
  const [rc, r] = makeCanvas(W, H);
  const [bc, b] = makeCanvas(W, H);
  const [ec, e] = makeCanvas(W, H);

  // Dark walnut frame
  a.fillStyle = PALETTE.walnut[0];
  a.fillRect(0, 0, W, H);
  r.fillStyle = gray(140);
  r.fillRect(0, 0, W, H);
  b.fillStyle = gray(235);
  b.fillRect(0, 0, W, H);
  e.fillStyle = '#000000';
  e.fillRect(0, 0, W, H);

  // 2x3 warm leaded glass panes
  const paneCols = [6, 34];
  const paneRows = [6, 34, 62];
  for (const px of paneCols) {
    for (const py of paneRows) {
      const grad = a.createLinearGradient(px, py, px, py + 24);
      grad.addColorStop(0, '#FFD99B');
      grad.addColorStop(1, '#F29F4B');
      a.fillStyle = grad;
      a.fillRect(px, py, 24, 24);
      a.fillStyle = 'rgba(255,250,235,0.45)';
      a.fillRect(px + 2, py + 2, 6, 16);

      r.fillStyle = gray(30);
      r.fillRect(px, py, 24, 24);
      b.fillStyle = gray(80);
      b.fillRect(px, py, 24, 24);

      const eGrad = e.createLinearGradient(px, py, px, py + 24);
      eGrad.addColorStop(0, '#FFC673');
      eGrad.addColorStop(1, '#E07B32');
      e.fillStyle = eGrad;
      e.fillRect(px, py, 24, 24);
    }
  }
  return {
    map: toTexture(ac, true, 1, 1, false),
    roughnessMap: toTexture(rc, false, 1, 1, false),
    bumpMap: toTexture(bc, false, 1, 1, false),
    emissiveMap: toTexture(ec, true, 1, 1, false),
  };
}

export function createBistroMarqueeSign(): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const W = 128;
  const H = 40;
  const [ac, a] = makeCanvas(W, H);
  const [ec, e] = makeCanvas(W, H);

  a.fillStyle = '#201311';
  a.fillRect(0, 0, W, H);
  a.strokeStyle = PALETTE.gold[2];
  a.lineWidth = 3;
  a.strokeRect(2, 2, W - 4, H - 4);
  a.strokeStyle = PALETTE.gold[3];
  a.lineWidth = 1;
  a.strokeRect(5, 5, W - 10, H - 10);

  a.fillStyle = '#FFE4A0';
  a.font = 'bold 20px Georgia, serif';
  a.textAlign = 'center';
  a.textBaseline = 'middle';
  a.fillText('BISTRO', W / 2, H / 2 + 1);

  e.fillStyle = '#000000';
  e.fillRect(0, 0, W, H);
  e.fillStyle = '#FFB85C';
  e.font = 'bold 20px Georgia, serif';
  e.textAlign = 'center';
  e.textBaseline = 'middle';
  e.fillText('BISTRO', W / 2, H / 2 + 1);
  // Corner marquee bulb dots
  e.fillStyle = '#FFEAB0';
  for (let x = 10; x < W - 8; x += 14) {
    e.fillRect(x, 2, 2, 2);
    e.fillRect(x, H - 4, 2, 2);
  }

  return {
    map: toTexture(ac, true, 1, 1, false),
    emissiveMap: toTexture(ec, true, 1, 1, false),
  };
}

export function createFramedPainting(seed: number): THREE.CanvasTexture {
  const W = 48;
  const H = 36;
  const [c, ctx] = makeCanvas(W, H);
  // Gold ornate frame
  ctx.fillStyle = PALETTE.gold[1];
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.gold[3];
  ctx.fillRect(2, 2, W - 4, 2);
  ctx.fillRect(2, 2, 2, H - 4);

  const variant = seed % 3;
  if (variant === 0) {
    // Sunset harbor
    ctx.fillStyle = '#4C6B94';
    ctx.fillRect(4, 4, 40, 14);
    ctx.fillStyle = '#E89554';
    ctx.fillRect(4, 14, 40, 6);
    ctx.fillStyle = '#FCD27A';
    ctx.fillRect(20, 12, 8, 6);
    ctx.fillStyle = '#334E73';
    ctx.fillRect(4, 20, 40, 12);
    ctx.fillStyle = '#E89E5C';
    ctx.fillRect(19, 22, 10, 2);
    ctx.fillRect(21, 26, 6, 2);
  } else if (variant === 1) {
    // Still-life wine & bread
    ctx.fillStyle = '#3C2824';
    ctx.fillRect(4, 4, 40, 28);
    ctx.fillStyle = '#B89B7A';
    ctx.fillRect(4, 22, 40, 10);
    ctx.fillStyle = '#26422C';
    ctx.fillRect(16, 10, 6, 15);
    ctx.fillStyle = '#9E2A38';
    ctx.fillRect(26, 16, 4, 6);
    ctx.fillStyle = '#E8BA78';
    ctx.fillRect(10, 22, 12, 5);
  } else {
    // Sunflowers vase
    ctx.fillStyle = '#53738F';
    ctx.fillRect(4, 4, 40, 28);
    ctx.fillStyle = '#735036';
    ctx.fillRect(4, 24, 40, 8);
    ctx.fillStyle = '#5C8A9E';
    ctx.fillRect(20, 16, 8, 10);
    ctx.fillStyle = '#F2C14E';
    ctx.fillRect(16, 8, 7, 7);
    ctx.fillRect(24, 7, 7, 7);
    ctx.fillRect(20, 11, 7, 6);
    ctx.fillStyle = '#5E381F';
    ctx.fillRect(19, 10, 2, 2);
    ctx.fillRect(27, 9, 2, 2);
  }
  return toTexture(c, true, 1, 1, false);
}

export function createWoodGrainPbr(tone: 'walnut' | 'mahogany' | 'oak'): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(tone === 'walnut' ? 910 : tone === 'mahogany' ? 920 : 930);

  const base = tone === 'walnut' ? '#5E3A26' : tone === 'mahogany' ? '#4C241B' : '#9B6C43';
  const dark = tone === 'walnut' ? '#3B2114' : tone === 'mahogany' ? '#2A120D' : '#6E4828';
  const light = tone === 'walnut' ? '#7E5338' : tone === 'mahogany' ? '#6D3729' : '#BE8D5C';

  a.fillStyle = base;
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(tone === 'mahogany' ? 98 : 124);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(142);
  b.fillRect(0, 0, S, S);

  // Flowing realistic wood grain fibers
  for (let y = 0; y < S; y++) {
    const wave = Math.sin(y * 0.14) * 0.5 + Math.cos(y * 0.05) * 0.5;
    a.fillStyle = wave > 0.2 ? light : wave < -0.25 ? dark : base;
    a.globalAlpha = 0.24 + rand() * 0.16;
    a.fillRect(0, y, S, 1);

    const rv = Math.round((tone === 'mahogany' ? 88 : 112) + wave * 24 + (rand() - 0.5) * 14);
    r.fillStyle = gray(rv);
    r.fillRect(0, y, S, 1);

    const bv = Math.round(145 + wave * 34 + (rand() - 0.5) * 16);
    b.fillStyle = gray(bv);
    b.fillRect(0, y, S, 1);
  }
  a.globalAlpha = 1;

  // Fine elongated wood pores & subtle satin streaks
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    const len = 10 + Math.floor(rand() * 28);
    a.fillStyle = rand() < 0.55 ? 'rgba(30,14,8,0.28)' : 'rgba(225,180,130,0.14)';
    a.fillRect(x, y, len, 1);
    b.fillStyle = gray(95);
    b.fillRect(x, y, len, 1);
  }

  return {
    map: toTexture(ac, true, 1, 1, true),
    roughnessMap: toTexture(rc, false, 1, 1, true),
    bumpMap: toTexture(bc, false, 1, 1, true),
  };
}

export function createBrushedSteelPbr(): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(940);

  const grad = a.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, '#B5BEC9');
  grad.addColorStop(0.5, '#C8D0DA');
  grad.addColorStop(1, '#9BA5B2');
  a.fillStyle = grad;
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(74);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(132);
  b.fillRect(0, 0, S, S);

  // Silky brushed stainless micro-lines (subtle, no heavy zebra banding!)
  for (let y = 0; y < S; y++) {
    const v = rand();
    a.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.038)' : 'rgba(42,50,60,0.032)';
    a.fillRect(0, y, S, 1);
    r.fillStyle = gray(62 + Math.floor(v * 20));
    r.fillRect(0, y, S, 1);
    b.fillStyle = gray(122 + Math.floor(v * 14));
    b.fillRect(0, y, S, 1);
  }
  return {
    map: toTexture(ac, true, 1, 1, true),
    roughnessMap: toTexture(rc, false, 1, 1, true),
    bumpMap: toTexture(bc, false, 1, 1, true),
  };
}

export function createBrushedBrassPbr(): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(950);

  const grad = a.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, '#CFA04C');
  grad.addColorStop(0.5, '#E2BA68');
  grad.addColorStop(1, '#B58334');
  a.fillStyle = grad;
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(68);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(135);
  b.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const v = rand();
    a.fillStyle = v > 0.5 ? 'rgba(255,244,200,0.14)' : 'rgba(85,54,18,0.12)';
    a.fillRect(0, y, S, 1);
    r.fillStyle = gray(48 + Math.floor(v * 44));
    r.fillRect(0, y, S, 1);
    b.fillStyle = gray(118 + Math.floor(v * 34));
    b.fillRect(0, y, S, 1);
  }
  return {
    map: toTexture(ac, true, 1, 1, true),
    roughnessMap: toTexture(rc, false, 1, 1, true),
    bumpMap: toTexture(bc, false, 1, 1, true),
  };
}

export function createMarblePbr(tone: 'carrara' | 'emerald' = 'carrara'): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(tone === 'carrara' ? 960 : 965);

  a.fillStyle = tone === 'carrara' ? '#EFECE6' : '#1E3D36';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(42);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(145);
  b.fillRect(0, 0, S, S);

  // Soft cloudy mineral patches
  for (let i = 0; i < 24; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rad = 14 + rand() * 26;
    const g = a.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0, tone === 'carrara' ? 'rgba(198,192,182,0.22)' : 'rgba(65,122,106,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    a.fillStyle = g;
    a.beginPath();
    a.arc(cx, cy, rad, 0, Math.PI * 2);
    a.fill();
  }

  // Organic diagonal marble veins
  for (let v = 0; v < 7; v++) {
    let x = rand() * S;
    let y = 0;
    a.strokeStyle = tone === 'carrara' ? 'rgba(130,126,122,0.34)' : 'rgba(218,236,224,0.32)';
    a.lineWidth = 1 + rand() * 1.4;
    b.strokeStyle = gray(118);
    b.lineWidth = 1.2;
    a.beginPath();
    b.beginPath();
    a.moveTo(x, y);
    b.moveTo(x, y);
    for (let step = 0; step < 12; step++) {
      x += (rand() - 0.35) * 18;
      y += S / 11;
      a.lineTo(x, y);
      b.lineTo(x, y);
    }
    a.stroke();
    b.stroke();
  }

  return {
    map: toTexture(ac, true, 1, 1, true),
    roughnessMap: toTexture(rc, false, 1, 1, true),
    bumpMap: toTexture(bc, false, 1, 1, true),
  };
}

export function createLeatherPbr(tone: 'burgundy' | 'espresso' = 'burgundy'): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(tone === 'burgundy' ? 970 : 975);

  a.fillStyle = tone === 'burgundy' ? '#6E1E28' : '#3C251C';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(132);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(150);
  b.fillRect(0, 0, S, S);

  // Subtle pebbled leather grain
  for (let i = 0; i < 650; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    a.fillStyle = rand() < 0.5 ? 'rgba(255,220,200,0.06)' : 'rgba(15,6,6,0.12)';
    a.fillRect(x, y, 2, 2);
    b.fillStyle = gray(128 + Math.floor(rand() * 44));
    b.fillRect(x, y, 2, 2);
  }
  // Chesterfield tufted diamond seams
  a.strokeStyle = 'rgba(24,8,10,0.42)';
  a.lineWidth = 2;
  b.strokeStyle = gray(62);
  b.lineWidth = 2.5;
  for (let k = -S; k < S * 2; k += 32) {
    a.beginPath();
    a.moveTo(k, 0);
    a.lineTo(k + S, S);
    a.moveTo(k + S, 0);
    a.lineTo(k, S);
    a.stroke();
    b.beginPath();
    b.moveTo(k, 0);
    b.lineTo(k + S, S);
    b.moveTo(k + S, 0);
    b.lineTo(k, S);
    b.stroke();
  }

  return {
    map: toTexture(ac, true, 1, 1, true),
    roughnessMap: toTexture(rc, false, 1, 1, true),
    bumpMap: toTexture(bc, false, 1, 1, true),
  };
}

export function createAquariumBackdrop(): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const W = 192;
  const H = 96;
  const [ac, a] = makeCanvas(W, H);
  const [ec, e] = makeCanvas(W, H);

  const water = a.createLinearGradient(0, 0, 0, H);
  water.addColorStop(0, '#3FD4E8');
  water.addColorStop(0.55, '#198DB8');
  water.addColorStop(1, '#0F4B73');
  a.fillStyle = water;
  a.fillRect(0, 0, W, H);
  e.fillStyle = water;
  e.fillRect(0, 0, W, H);

  // Shimmering caustic light shafts from top
  for (let i = 0; i < 6; i++) {
    const x = 16 + i * 32;
    const g = a.createLinearGradient(x, 0, x + 12, H * 0.8);
    g.addColorStop(0, 'rgba(195,250,255,0.45)');
    g.addColorStop(1, 'rgba(195,250,255,0)');
    a.fillStyle = g;
    a.beginPath();
    a.moveTo(x, 0);
    a.lineTo(x + 14, 0);
    a.lineTo(x + 28, H * 0.8);
    a.lineTo(x + 6, H * 0.8);
    a.closePath();
    a.fill();
  }

  // Sand bed & coral reef silhouettes
  a.fillStyle = '#D9C28B';
  a.fillRect(0, H - 14, W, 14);
  const corals: Array<[number, number, number, string]> = [
    [28, H - 14, 24, '#F07167'],
    [66, H - 14, 18, '#F7A072'],
    [122, H - 14, 26, '#E86A92'],
    [162, H - 14, 20, '#68D08F'],
  ];
  for (const [cx, cy, ch, col] of corals) {
    a.fillStyle = col;
    a.beginPath();
    a.arc(cx, cy - ch * 0.5, ch * 0.48, 0, Math.PI * 2);
    a.fill();
  }

  // Bright tropical clownfish & angelfish
  const fishes: Array<[number, number, string]> = [
    [42, 34, '#FF9E3D'],
    [96, 46, '#FFE066'],
    [146, 30, '#FF6B6B'],
    [72, 62, '#A2F5E8'],
  ];
  for (const [fx, fy, col] of fishes) {
    a.fillStyle = col;
    a.beginPath();
    a.ellipse(fx, fy, 7, 4, 0, 0, Math.PI * 2);
    a.fill();
    a.beginPath();
    a.moveTo(fx - 6, fy);
    a.lineTo(fx - 12, fy - 4);
    a.lineTo(fx - 12, fy + 4);
    a.closePath();
    a.fill();
    e.fillStyle = col;
    e.beginPath();
    e.ellipse(fx, fy, 7, 4, 0, 0, Math.PI * 2);
    e.fill();
  }

  return {
    map: toTexture(ac, true, 1, 1, false),
    emissiveMap: toTexture(ec, true, 1, 1, false),
  };
}

/** Realistic tileable translucent water surface with caustic web & gentle wave bump map */
export function createWaterSurfacePbr(): PbrTextureSet {
  const S = 256;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(982);

  // Subtle deep-jade translucent tint
  const grad = a.createRadialGradient(S * 0.5, S * 0.5, 10, S * 0.5, S * 0.5, S * 0.72);
  grad.addColorStop(0, '#3C9DA8');
  grad.addColorStop(0.6, '#237583');
  grad.addColorStop(1, '#164F5C');
  a.fillStyle = grad;
  a.fillRect(0, 0, S, S);

  // Mirror-smooth glossy base roughness with subtle wave variation
  r.fillStyle = gray(22);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(128);
  b.fillRect(0, 0, S, S);

  // Seamless overlapping wave ripples & caustic filaments (drawn with toroidal wrap)
  for (let i = 0; i < 42; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rx = 18 + rand() * 34;
    const ry = 10 + rand() * 22;
    const rot = rand() * Math.PI;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        // Soft luminous caustic net on albedo
        a.save();
        a.translate(cx + ox, cy + oy);
        a.rotate(rot);
        a.strokeStyle = 'rgba(186, 244, 248, 0.17)';
        a.lineWidth = 1.6;
        a.beginPath();
        a.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        a.stroke();
        a.restore();

        // Wave crest normal/bump ridge
        b.save();
        b.translate(cx + ox, cy + oy);
        b.rotate(rot);
        const bg = b.createRadialGradient(0, 0, 0, 0, 0, rx);
        bg.addColorStop(0, 'rgba(218,218,218,0.28)');
        bg.addColorStop(0.55, 'rgba(164,164,164,0.12)');
        bg.addColorStop(1, 'rgba(92,92,92,0)');
        b.fillStyle = bg;
        b.beginPath();
        b.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        b.fill();
        b.restore();
      }
    }
  }

  // Fine shimmering horizontal capillary waves
  for (let y = 0; y < S; y += 3) {
    const phase = Math.sin((y / S) * Math.PI * 8);
    b.fillStyle = gray(Math.round(128 + phase * 18));
    b.globalAlpha = 0.24;
    b.fillRect(0, y, S, 2);
    r.fillStyle = gray(Math.round(18 + (phase + 1) * 10));
    r.globalAlpha = 0.3;
    r.fillRect(0, y, S, 2);
  }
  b.globalAlpha = 1;
  r.globalAlpha = 1;

  return {
    map: toTexture(ac, true, 1.5, 1.5, true),
    roughnessMap: toTexture(rc, false, 1.5, 1.5, true),
    bumpMap: toTexture(bc, false, 1.5, 1.5, true),
  };
}

/** Realistic submerged river-pebble & dark-moss pond floor texture with depth vignette */
export function createPondBedPbr(): PbrTextureSet {
  const S = 256;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(991);

  // Dark deep-pond basin gradient (darker near stone walls & center depth)
  const bg = a.createRadialGradient(S * 0.5, S * 0.5, 16, S * 0.5, S * 0.5, S * 0.72);
  bg.addColorStop(0, '#1D3C3D');
  bg.addColorStop(0.55, '#172E2F');
  bg.addColorStop(1, '#0F1C1E');
  a.fillStyle = bg;
  a.fillRect(0, 0, S, S);

  r.fillStyle = gray(148);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(96);
  b.fillRect(0, 0, S, S);

  // Smooth river pebbles & mossy river stones scattered across the pond bed
  const pebbleCols = ['#2C3B3A', '#3B4842', '#475247', '#273438', '#52594E', '#334039', '#5A5549'];
  for (let i = 0; i < 220; i++) {
    const px = rand() * S;
    const py = rand() * S;
    const rx = 5 + rand() * 11;
    const ry = 4 + rand() * 8;
    const rot = rand() * Math.PI;
    const col = pebbleCols[Math.floor(rand() * pebbleCols.length)];

    a.save();
    a.translate(px, py);
    a.rotate(rot);
    a.fillStyle = col;
    a.beginPath();
    a.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    a.fill();
    // Wet pebble top specular tint
    a.fillStyle = 'rgba(130, 185, 180, 0.14)';
    a.beginPath();
    a.ellipse(-rx * 0.22, -ry * 0.22, rx * 0.45, ry * 0.36, 0, 0, Math.PI * 2);
    a.fill();
    a.restore();

    b.save();
    b.translate(px, py);
    b.rotate(rot);
    const pb = b.createRadialGradient(0, 0, 1, 0, 0, rx);
    pb.addColorStop(0, gray(210));
    pb.addColorStop(1, gray(90));
    b.fillStyle = pb;
    b.beginPath();
    b.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    b.fill();
    b.restore();
  }

  // Subtle submerged olive-moss cushions & golden underwater dappled light
  for (let i = 0; i < 18; i++) {
    const mx = rand() * S;
    const my = rand() * S;
    const rad = 14 + rand() * 24;
    const mg = a.createRadialGradient(mx, my, 2, mx, my, rad);
    mg.addColorStop(0, i < 10 ? 'rgba(54, 96, 58, 0.36)' : 'rgba(140, 220, 215, 0.14)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    a.fillStyle = mg;
    a.beginPath();
    a.arc(mx, my, rad, 0, Math.PI * 2);
    a.fill();
  }

  // Edge ambient occlusion shadow against the stone curb walls
  const edge = a.createRadialGradient(S * 0.5, S * 0.5, S * 0.32, S * 0.5, S * 0.5, S * 0.66);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(6,12,14,0.58)');
  a.fillStyle = edge;
  a.fillRect(0, 0, S, S);

  return {
    map: toTexture(ac, true, 1, 1, false),
    roughnessMap: toTexture(rc, false, 1, 1, false),
    bumpMap: toTexture(bc, false, 1, 1, false),
  };
}

/** Weathered Kyoto granite stone PBR for Zen pond curbs, stone lanterns, and river boulders */
export function createZenGranitePbr(): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(994);

  a.fillStyle = '#7C7A72';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(206);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(132);
  b.fillRect(0, 0, S, S);

  // Subtle mineral mottling + damp mossy patina patches
  for (let i = 0; i < 24; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rad = 10 + rand() * 20;
    const g = a.createRadialGradient(cx, cy, 1, cx, cy, rad);
    g.addColorStop(
      0,
      i % 4 === 0
        ? 'rgba(72, 92, 62, 0.24)'
        : i % 2 === 0
          ? 'rgba(165, 162, 152, 0.22)'
          : 'rgba(58, 56, 52, 0.24)'
    );
    g.addColorStop(1, 'rgba(0,0,0,0)');
    a.fillStyle = g;
    a.beginPath();
    a.arc(cx, cy, rad, 0, Math.PI * 2);
    a.fill();
  }

  // Fine granite quartz & biotite crystal speckle
  for (let i = 0; i < 1400; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    const v = rand();
    a.fillStyle = v > 0.65 ? 'rgba(225,222,212,0.34)' : v < 0.35 ? 'rgba(40,38,34,0.38)' : 'rgba(120,122,112,0.22)';
    a.fillRect(x, y, 2, 2);
    b.fillStyle = gray(95 + Math.floor(v * 95));
    b.fillRect(x, y, 2, 2);
    r.fillStyle = gray(175 + Math.floor(v * 65));
    r.fillRect(x, y, 2, 2);
  }

  return {
    map: toTexture(ac, true, 1, 1, true),
    roughnessMap: toTexture(rc, false, 1, 1, true),
    bumpMap: toTexture(bc, false, 1, 1, true),
  };
}

/** Raked white-grey Japanese Zen karesansui gravel PBR */
export function createRakedGravelPbr(): PbrTextureSet {
  const S = 128;
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [bc, b] = makeCanvas(S, S);
  const rand = seededRand(997);

  a.fillStyle = '#D9D4C7';
  a.fillRect(0, 0, S, S);
  r.fillStyle = gray(228);
  r.fillRect(0, 0, S, S);
  b.fillStyle = gray(128);
  b.fillRect(0, 0, S, S);

  // Raked comb wave ridges
  for (let y = 0; y < S; y++) {
    const ridge = Math.sin((y / 8) * Math.PI * 2);
    const shade = Math.round(212 + ridge * 18);
    a.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
    a.fillRect(0, y, S, 1);
    b.fillStyle = gray(Math.round(128 + ridge * 68));
    b.fillRect(0, y, S, 1);
  }

  // Fine mineral gravel grains
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    const v = rand();
    a.fillStyle = v > 0.5 ? 'rgba(255,252,244,0.3)' : 'rgba(110,104,94,0.28)';
    a.fillRect(x, y, 2, 2);
  }

  return {
    map: toTexture(ac, true, 2, 2, true),
    roughnessMap: toTexture(rc, false, 2, 2, true),
    bumpMap: toTexture(bc, false, 2, 2, true),
  };
}


