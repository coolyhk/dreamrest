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
  wrap = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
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

export function createWallTexture(style: 'brick_walnut' | 'paris_cream' | 'timber_warm', repeatX = 4): PbrTextureSet {
  const W = 128;
  const H = 128;
  const [ac, a] = makeCanvas(W, H);
  const [rc, r] = makeCanvas(W, H);
  const [bc, b] = makeCanvas(W, H);
  const rand = seededRand(style === 'brick_walnut' ? 606 : style === 'paris_cream' ? 707 : 808);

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
    // Delicate vertical wallpaper stripes
    for (let x = 0; x < W; x += 8) {
      a.fillStyle = x % 16 === 0 ? 'rgba(201,179,147,0.32)' : 'rgba(255,248,236,0.22)';
      a.fillRect(x, 0, 3, 92);
    }
    // Framed molding trim
    a.strokeStyle = '#C9B393';
    a.lineWidth = 2;
    a.strokeRect(10, 14, 44, 60);
    a.strokeRect(74, 14, 44, 60);
    b.strokeStyle = gray(220);
    b.strokeRect(10, 14, 44, 60);
    b.strokeRect(74, 14, 44, 60);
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
    // Vertical timber beams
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
