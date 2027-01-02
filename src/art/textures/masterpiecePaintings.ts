import * as THREE from 'three';
import { seededRand } from '../palette';
import { MASTERPIECE_PAINTING_DATA } from './masterpiecePaintingAssets';
import type { FurnitureType } from '../../sim/types';

export type MasterpieceType =
  | 'painting_easel'
  | 'painting_starry_night'
  | 'painting_mona_lisa'
  | 'painting_pearl_earring'
  | 'painting_water_lilies'
  | 'painting_great_wave'
  | 'painting_sunflowers'
  | 'painting_louvre_masterpiece';

export const MASTERPIECE_TYPES: ReadonlySet<FurnitureType> = new Set<FurnitureType>([
  'painting_easel',
  'painting_starry_night',
  'painting_mona_lisa',
  'painting_pearl_earring',
  'painting_water_lilies',
  'painting_great_wave',
  'painting_sunflowers',
  'painting_louvre_masterpiece',
]);

export interface MasterpieceTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aspect: number;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function paintCanvasWeaveAndImpasto(
  w: number,
  h: number,
  seed: number,
  swirlMode: boolean
): { bump: HTMLCanvasElement; rough: HTMLCanvasElement } {
  const [bc, b] = createCanvas(w, h);
  const [rc, r] = createCanvas(w, h);
  const rand = seededRand(seed);

  b.fillStyle = 'rgb(128,128,128)';
  b.fillRect(0, 0, w, h);
  r.fillStyle = 'rgb(148,148,148)';
  r.fillRect(0, 0, w, h);

  // Linen canvas cross-weave
  b.fillStyle = 'rgba(150,150,150,0.22)';
  for (let y = 0; y < h; y += 3) b.fillRect(0, y, w, 1);
  for (let x = 0; x < w; x += 3) b.fillRect(x, 0, 1, h);

  // Oil paint impasto strokes
  const strokeCount = swirlMode ? 220 : 120;
  for (let i = 0; i < strokeCount; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 6 + rand() * 14;
    const angle = swirlMode ? Math.sin(x * 0.04) * 0.8 + Math.cos(y * 0.04) * 0.6 : (rand() - 0.5) * 0.7;
    const shade = 145 + Math.floor(rand() * 75);
    b.save();
    b.translate(x, y);
    b.rotate(angle);
    b.fillStyle = `rgba(${shade},${shade},${shade},0.45)`;
    b.fillRect(-len / 2, -1.5, len, 3);
    b.restore();

    const rv = 92 + Math.floor(rand() * 68);
    r.save();
    r.translate(x, y);
    r.rotate(angle);
    r.fillStyle = `rgba(${rv},${rv},${rv},0.45)`;
    r.fillRect(-len / 2, -1.5, len, 3);
    r.restore();
  }
  return { bump: bc, rough: rc };
}

function drawMasterpieceToContext(ctx: CanvasRenderingContext2D, type: MasterpieceType, w: number, h: number): void {
  const rand = seededRand(
    type === 'painting_starry_night'
      ? 1101
      : type === 'painting_mona_lisa'
        ? 1102
        : type === 'painting_pearl_earring'
          ? 1103
          : type === 'painting_water_lilies'
            ? 1104
            : type === 'painting_great_wave'
              ? 1105
              : type === 'painting_sunflowers'
                ? 1106
                : 1107
  );

  if (type === 'painting_starry_night') {
    // Deep cobalt sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    sky.addColorStop(0, '#0E1C42');
    sky.addColorStop(0.55, '#1D3C7A');
    sky.addColorStop(1, '#4C7FB3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Swirling Van Gogh wind ribbons
    ctx.lineCap = 'round';
    const swirlCenters = [
      { x: w * 0.42, y: h * 0.34, r: 28, c: '#76A9DF' },
      { x: w * 0.68, y: h * 0.36, r: 22, c: '#9CC7EC' },
    ];
    for (const sw of swirlCenters) {
      for (let ring = 0; ring < 4; ring++) {
        ctx.strokeStyle = ring % 2 === 0 ? sw.c : '#3B6CB0';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r - ring * 5.5, ring * 0.7, Math.PI * 1.65 + ring * 0.7);
        ctx.stroke();
      }
    }
    // Dashed directional sky strokes
    for (let i = 0; i < 90; i++) {
      const sx = rand() * w;
      const sy = rand() * h * 0.64;
      ctx.strokeStyle = rand() < 0.35 ? '#A6CEF0' : rand() < 0.7 ? '#3B69AD' : '#182D63';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 8 + rand() * 8, sy + Math.sin(sx * 0.05) * 4);
      ctx.stroke();
    }

    // Glowing stars & crescent moon
    const stars = [
      { x: w * 0.16, y: h * 0.16, r: 6 },
      { x: w * 0.33, y: h * 0.13, r: 5 },
      { x: w * 0.56, y: h * 0.18, r: 6.5 },
      { x: w * 0.25, y: h * 0.37, r: 5 },
      { x: w * 0.49, y: h * 0.47, r: 4.5 },
      { x: w * 0.76, y: h * 0.27, r: 5 },
    ];
    for (const st of stars) {
      const g = ctx.createRadialGradient(st.x, st.y, 1, st.x, st.y, st.r * 2.4);
      g.addColorStop(0, '#FFF6B3');
      g.addColorStop(0.45, 'rgba(246,214,98,0.68)');
      g.addColorStop(1, 'rgba(246,214,98,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Radiant crescent moon at top-right
    const mx = w * 0.84;
    const my = h * 0.17;
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 24);
    mg.addColorStop(0, '#FFF29C');
    mg.addColorStop(0.55, 'rgba(245,193,66,0.75)');
    mg.addColorStop(1, 'rgba(245,193,66,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE46B';
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#254C8B';
    ctx.beginPath();
    ctx.arc(mx - 4, my - 2, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Rolling dark hills
    ctx.fillStyle = '#13264D';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    ctx.quadraticCurveTo(w * 0.3, h * 0.58, w * 0.65, h * 0.66);
    ctx.quadraticCurveTo(w * 0.85, h * 0.62, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Village rooftops & warm windows + church steeple
    ctx.fillStyle = '#1A243B';
    ctx.fillRect(w * 0.32, h * 0.72, w * 0.62, h * 0.28);
    ctx.fillStyle = '#263452';
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.78);
    ctx.lineTo(w * 0.62, h * 0.54);
    ctx.lineTo(w * 0.66, h * 0.78);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = '#F7CA63';
      ctx.fillRect(w * 0.35 + (i % 7) * 12, h * 0.78 + Math.floor(i / 7) * 11, 4, 5);
    }

    // Flame-like foreground cypress tree on left
    ctx.fillStyle = '#0B1618';
    ctx.beginPath();
    ctx.moveTo(w * 0.08, h);
    ctx.bezierCurveTo(w * 0.04, h * 0.65, w * 0.14, h * 0.36, w * 0.19, h * 0.14);
    ctx.bezierCurveTo(w * 0.25, h * 0.36, w * 0.27, h * 0.66, w * 0.28, h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1D332B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.95);
    ctx.quadraticCurveTo(w * 0.14, h * 0.55, w * 0.19, h * 0.2);
    ctx.stroke();
    return;
  }

  if (type === 'painting_mona_lisa') {
    // Sfumato Renaissance misty mountain landscape
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#5E7C74');
    bg.addColorStop(0.35, '#8FA184');
    bg.addColorStop(0.6, '#5D5438');
    bg.addColorStop(1, '#261D15');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Distant ochre hills & winding river
    ctx.fillStyle = '#4B5E54';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.44);
    ctx.quadraticCurveTo(w * 0.25, h * 0.34, w * 0.5, h * 0.42);
    ctx.quadraticCurveTo(w * 0.8, h * 0.32, w, h * 0.42);
    ctx.lineTo(w, h * 0.65);
    ctx.lineTo(0, h * 0.65);
    ctx.closePath();
    ctx.fill();

    // Dark Renaissance dress & folded arms
    ctx.fillStyle = '#231C16';
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h);
    ctx.quadraticCurveTo(w * 0.2, h * 0.58, w * 0.5, h * 0.55);
    ctx.quadraticCurveTo(w * 0.8, h * 0.58, w * 0.86, h);
    ctx.closePath();
    ctx.fill();
    // Warm amber sleeve folds
    ctx.fillStyle = '#5C4327';
    ctx.beginPath();
    ctx.ellipse(w * 0.28, h * 0.78, w * 0.11, h * 0.14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.72, h * 0.78, w * 0.11, h * 0.14, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Graceful neck & neckline
    ctx.fillStyle = '#D7B287';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.58, w * 0.17, h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w * 0.44, h * 0.43, w * 0.12, h * 0.14);

    // Dark parted hair & translucent veil
    ctx.fillStyle = '#1D140E';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.34, w * 0.22, h * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w * 0.28, h * 0.34, w * 0.1, h * 0.26);
    ctx.fillRect(w * 0.62, h * 0.34, w * 0.1, h * 0.26);

    // Illuminated oval face (sfumato warmth)
    const faceG = ctx.createRadialGradient(w * 0.48, h * 0.32, 3, w * 0.5, h * 0.35, w * 0.18);
    faceG.addColorStop(0, '#F0D3A8');
    faceG.addColorStop(0.7, '#D4AC7E');
    faceG.addColorStop(1, '#9E7850');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.34, w * 0.145, h * 0.145, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft eyes & enigmatic smile
    ctx.fillStyle = '#2A1B12';
    ctx.fillRect(w * 0.42, h * 0.32, 6, 3);
    ctx.fillRect(w * 0.53, h * 0.32, 6, 3);
    ctx.strokeStyle = '#734B32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.49, h * 0.33);
    ctx.lineTo(w * 0.48, h * 0.38);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.405, 8, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Folded hands resting softly at bottom
    ctx.fillStyle = '#DFBC8E';
    ctx.beginPath();
    ctx.ellipse(w * 0.48, h * 0.86, w * 0.16, h * 0.045, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9A276';
    ctx.beginPath();
    ctx.ellipse(w * 0.54, h * 0.89, w * 0.15, h * 0.04, 0.1, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (type === 'painting_pearl_earring') {
    // Vermeer pitch-black chiaroscuro backdrop
    ctx.fillStyle = '#0D0E12';
    ctx.fillRect(0, 0, w, h);

    // Ochre-brown Dutch jacket & crisp white collar
    ctx.fillStyle = '#8E6D3B';
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h);
    ctx.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.54, h * 0.58);
    ctx.quadraticCurveTo(w * 0.78, h * 0.65, w * 0.86, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#EFE9DD';
    ctx.beginPath();
    ctx.moveTo(w * 0.44, h * 0.59);
    ctx.lineTo(w * 0.58, h * 0.58);
    ctx.lineTo(w * 0.5, h * 0.68);
    ctx.closePath();
    ctx.fill();

    // Iconic ultramarine blue turban + cascading golden yellow silk tail
    ctx.fillStyle = '#D9AC48';
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.34);
    ctx.quadraticCurveTo(w * 0.82, h * 0.46, w * 0.76, h * 0.72);
    ctx.quadraticCurveTo(w * 0.62, h * 0.66, w * 0.56, h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E4C9A';
    ctx.beginPath();
    ctx.ellipse(w * 0.53, h * 0.3, w * 0.23, h * 0.19, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3870C8';
    ctx.beginPath();
    ctx.ellipse(w * 0.47, h * 0.25, w * 0.15, h * 0.08, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Luminous over-the-shoulder profile face
    const fg = ctx.createRadialGradient(w * 0.38, h * 0.39, 3, w * 0.44, h * 0.42, w * 0.19);
    fg.addColorStop(0, '#FFF1DF');
    fg.addColorStop(0.65, '#E4BE99');
    fg.addColorStop(1, '#8C684C');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(w * 0.44, h * 0.42, w * 0.14, h * 0.14, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & softly parted coral lips
    ctx.fillStyle = '#241812';
    ctx.beginPath();
    ctx.arc(w * 0.38, h * 0.405, 3, 0, Math.PI * 2);
    ctx.arc(w * 0.48, h * 0.41, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.fillRect(w * 0.37, h * 0.398, 1.8, 1.8);
    ctx.fillRect(w * 0.47, h * 0.403, 1.8, 1.8);
    ctx.fillStyle = '#B85452';
    ctx.beginPath();
    ctx.ellipse(w * 0.42, h * 0.485, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // THE LUMINOUS PEARL EARRING!
    const px = w * 0.545;
    const py = h * 0.51;
    const pg = ctx.createRadialGradient(px - 2, py - 2, 1, px, py, 8);
    pg.addColorStop(0, '#FFFFFF');
    pg.addColorStop(0.45, '#E8EEF5');
    pg.addColorStop(1, '#687382');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (type === 'painting_water_lilies') {
    // Monet Giverny emerald & cerulean pond
    const pond = ctx.createLinearGradient(0, 0, 0, h);
    pond.addColorStop(0, '#2C5C48');
    pond.addColorStop(0.35, '#3E7A74');
    pond.addColorStop(0.7, '#4B8296');
    pond.addColorStop(1, '#264E5C');
    ctx.fillStyle = pond;
    ctx.fillRect(0, 0, w, h);

    // Impressionist horizontal water & willow reflection dabs
    const waterColors = ['#5FA194', '#7AB4C4', '#4B7D54', '#94B88A', '#88A6CF', '#396966'];
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = waterColors[Math.floor(rand() * waterColors.length)];
      ctx.globalAlpha = 0.45;
      ctx.fillRect(rand() * w, rand() * h, 10 + rand() * 18, 2.5 + rand() * 2);
    }
    ctx.globalAlpha = 1;

    // Arched Japanese green footbridge across top third
    ctx.strokeStyle = '#5F8F64';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.34);
    ctx.quadraticCurveTo(w * 0.5, h * 0.14, w, h * 0.34);
    ctx.stroke();
    ctx.strokeStyle = '#8BC28B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.25);
    ctx.quadraticCurveTo(w * 0.5, h * 0.06, w, h * 0.25);
    ctx.stroke();

    // Floating lily pads & pastel pink/white blossoms
    for (let i = 0; i < 24; i++) {
      const lx = 14 + rand() * (w - 28);
      const ly = h * 0.45 + rand() * (h * 0.48);
      ctx.fillStyle = rand() < 0.5 ? '#4E8A4E' : '#6AA35E';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 8 + rand() * 7, 3.2 + rand() * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (i % 2 === 0) {
        ctx.fillStyle = i % 4 === 0 ? '#F9C6D2' : '#FFF4E8';
        ctx.beginPath();
        ctx.ellipse(lx, ly - 1.5, 4.5, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F7DA6A';
        ctx.fillRect(lx - 1, ly - 2.5, 2, 2);
      }
    }
    return;
  }

  if (type === 'painting_great_wave') {
    // Hokusai warm parchment sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#E9DEC4');
    sky.addColorStop(0.55, '#EFE5CE');
    sky.addColorStop(1, '#D8C7A4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant snow-capped Mt. Fuji
    ctx.fillStyle = '#1D3F6E';
    ctx.beginPath();
    ctx.moveTo(w * 0.54, h * 0.72);
    ctx.lineTo(w * 0.67, h * 0.46);
    ctx.lineTo(w * 0.71, h * 0.46);
    ctx.lineTo(w * 0.84, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FBF8F0';
    ctx.beginPath();
    ctx.moveTo(w * 0.635, h * 0.54);
    ctx.lineTo(w * 0.67, h * 0.46);
    ctx.lineTo(w * 0.71, h * 0.46);
    ctx.lineTo(w * 0.745, h * 0.54);
    ctx.lineTo(w * 0.69, h * 0.51);
    ctx.closePath();
    ctx.fill();

    // Towering Prussian blue wave curl
    ctx.fillStyle = '#14335E';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.36);
    ctx.bezierCurveTo(w * 0.14, h * 0.08, w * 0.48, h * 0.04, w * 0.58, h * 0.34);
    ctx.bezierCurveTo(w * 0.44, h * 0.24, w * 0.32, h * 0.4, w * 0.42, h * 0.64);
    ctx.quadraticCurveTo(w * 0.72, h * 0.76, w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Lighter indigo wave bands
    ctx.strokeStyle = '#3B6FA8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.76);
    ctx.bezierCurveTo(w * 0.18, h * 0.28, w * 0.44, h * 0.16, w * 0.55, h * 0.34);
    ctx.stroke();

    // White claw-like seafoam crests
    ctx.fillStyle = '#F8F4EA';
    const foamPts: Array<[number, number, number]> = [
      [w * 0.46, h * 0.16, 12],
      [w * 0.54, h * 0.23, 10],
      [w * 0.59, h * 0.32, 9],
      [w * 0.34, h * 0.2, 11],
      [w * 0.22, h * 0.3, 10],
      [w * 0.12, h * 0.45, 9],
      [w * 0.74, h * 0.76, 10],
      [w * 0.88, h * 0.68, 9],
    ];
    for (const [fx, fy, fr] of foamPts) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Spray droplets
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      ctx.arc(w * 0.38 + rand() * (w * 0.36), h * 0.14 + rand() * (h * 0.32), 1.6 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Red cartouche signature stamp top-left
    ctx.fillStyle = '#C9493B';
    ctx.fillRect(w * 0.06, h * 0.08, 12, 26);
    ctx.fillStyle = '#F5E7C6';
    ctx.fillRect(w * 0.06 + 3, h * 0.08 + 4, 6, 18);
    return;
  }

  if (type === 'painting_sunflowers') {
    // Luminous golden-ochre background & tabletop
    ctx.fillStyle = '#E8CC76';
    ctx.fillRect(0, 0, w, h * 0.72);
    ctx.fillStyle = '#C9963A';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.strokeStyle = '#9E6E24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w, h * 0.72);
    ctx.stroke();

    // Two-tone ceramic vase
    ctx.fillStyle = '#D6A446';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.72, w * 0.2, h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F0D884';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.63, w * 0.18, h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4B6E7D';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.31, h * 0.72);
    ctx.lineTo(w * 0.69, h * 0.72);
    ctx.stroke();

    // Stems & leaves
    ctx.strokeStyle = '#4E7A3C';
    ctx.lineWidth = 3;
    const blooms: Array<[number, number, number]> = [
      [w * 0.5, h * 0.22, 16],
      [w * 0.3, h * 0.32, 15],
      [w * 0.7, h * 0.31, 15],
      [w * 0.42, h * 0.44, 16],
      [w * 0.6, h * 0.45, 16],
      [w * 0.24, h * 0.49, 13],
      [w * 0.76, h * 0.48, 13],
    ];
    for (const [bx, by] of blooms) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.58);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    // Radiant impasto sunflower blooms
    for (const [bx, by, br] of blooms) {
      for (let p = 0; p < 12; p++) {
        const a = (p / 12) * Math.PI * 2;
        ctx.fillStyle = p % 2 === 0 ? '#FFD43B' : '#E89D1E';
        ctx.beginPath();
        ctx.ellipse(bx + Math.cos(a) * br * 0.72, by + Math.sin(a) * br * 0.72, br * 0.42, br * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6B3E16';
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9E5C1E';
      ctx.beginPath();
      ctx.arc(bx - 1.5, by - 1.5, br * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (type === 'painting_louvre_masterpiece') {
    // Dramatic golden chiaroscuro sky + baroque tricolor banner glow + sunlit silhouette composition
    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#1B2234');
    sky.addColorStop(0.45, '#6C4A2B');
    sky.addColorStop(0.75, '#D9A44F');
    sky.addColorStop(1, '#F6DF98');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Warm smoke & sunlight haze plumes
    for (let i = 0; i < 8; i++) {
      const gx = w * (0.14 + (i % 4) * 0.24);
      const gy = h * (0.28 + Math.floor(i / 4) * 0.24);
      const rg = ctx.createRadialGradient(gx, gy, 8, gx, gy, w * 0.28);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(255, 224, 152, 0.34)' : 'rgba(54, 38, 28, 0.28)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }

    // Baroque tricolor flag soaring at upper center-right
    ctx.save();
    ctx.translate(w * 0.56, h * 0.14);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#22407D';
    ctx.fillRect(-w * 0.18, 0, w * 0.12, h * 0.22);
    ctx.fillStyle = '#FAF0DC';
    ctx.fillRect(-w * 0.06, 0, w * 0.12, h * 0.22);
    ctx.fillStyle = '#C42B37';
    ctx.fillRect(w * 0.06, 0, w * 0.12, h * 0.22);
    ctx.fillStyle = '#8C6239';
    ctx.fillRect(-w * 0.2, -h * 0.02, 7, h * 0.58);
    ctx.restore();

    // Sunlit central heroic silhouette & foreground crowd
    ctx.fillStyle = '#241812';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.72);
    ctx.lineTo(w * 0.18, h * 0.6);
    ctx.lineTo(w * 0.34, h * 0.65);
    ctx.lineTo(w * 0.44, h * 0.38);
    ctx.lineTo(w * 0.54, h * 0.4);
    ctx.lineTo(w * 0.66, h * 0.62);
    ctx.lineTo(w * 0.84, h * 0.56);
    ctx.lineTo(w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Golden rim highlight along crest
    ctx.fillStyle = 'rgba(248, 214, 128, 0.55)';
    ctx.fillRect(w * 0.43, h * 0.39, w * 0.09, h * 0.14);
    ctx.fillStyle = 'rgba(218, 170, 92, 0.28)';
    for (let i = 0; i < 42; i++) {
      ctx.fillRect(rand() * w, h * 0.15 + rand() * h * 0.7, 6 + rand() * 14, 2 + rand() * 4);
    }
    return;
  }

  // Default: painting_easel (Paris sunset boulevard)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
  sky.addColorStop(0, '#3D5B8A');
  sky.addColorStop(0.55, '#D9865B');
  sky.addColorStop(1, '#F9D68A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.58);
  ctx.fillStyle = '#393242';
  ctx.fillRect(0, h * 0.58, w, h * 0.42);
  // Distant Eiffel silhouette
  ctx.fillStyle = '#2B2233';
  ctx.beginPath();
  ctx.moveTo(w * 0.43, h * 0.58);
  ctx.lineTo(w * 0.49, h * 0.16);
  ctx.lineTo(w * 0.51, h * 0.16);
  ctx.lineTo(w * 0.57, h * 0.58);
  ctx.closePath();
  ctx.fill();
  // Warm cafe streetlamp reflections on wet pavement
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = 'rgba(255, 206, 118, 0.72)';
    ctx.fillRect(w * 0.15 + i * 22, h * 0.64 + (i % 2) * 8, 8, 22);
  }
}

const PAINTING_ASSET_KEY: Partial<Record<MasterpieceType, keyof typeof MASTERPIECE_PAINTING_DATA>> = {
  painting_easel: 'easel_bistro',
  painting_starry_night: 'starry_night',
  painting_mona_lisa: 'mona_lisa',
  painting_pearl_earring: 'pearl_earring',
  painting_water_lilies: 'water_lilies',
  painting_great_wave: 'great_wave',
  painting_sunflowers: 'sunflowers',
};

export function createMasterpieceTextureSet(type: MasterpieceType): MasterpieceTextureSet {
  const isLandscape =
    type === 'painting_water_lilies' || type === 'painting_great_wave' || type === 'painting_louvre_masterpiece';
  const w = isLandscape ? 512 : 384;
  const h = isLandscape ? 320 : 480;

  const [ac, a] = createCanvas(w, h);
  // Instant warm canvas underpainting before oil painting finishes decoding
  a.fillStyle = '#2c2017';
  a.fillRect(0, 0, w, h);
  drawMasterpieceToContext(a, type, w, h);

  const { bump, rough } = paintCanvasWeaveAndImpasto(
    256,
    256,
    type.length * 137,
    type === 'painting_starry_night' || type === 'painting_sunflowers'
  );

  const mkTex = (canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  const mapTex = mkTex(ac, true);

  // Decode inlined museum-grade oil painting artwork directly onto canvas (zero network / zero 403)
  const assetKey = PAINTING_ASSET_KEY[type];
  const dataUrl = assetKey ? MASTERPIECE_PAINTING_DATA[assetKey] : undefined;
  if (typeof Image !== 'undefined' && dataUrl) {
      const img = new Image();
      img.onload = () => {
        const srcAspect = img.width / Math.max(1, img.height);
        const dstAspect = w / h;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcAspect > dstAspect) {
          sw = img.height * dstAspect;
          sx = (img.width - sw) * 0.5;
        } else {
          sh = img.width / dstAspect;
          sy = (img.height - sh) * 0.5;
        }
        a.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        a.strokeStyle = 'rgba(32, 18, 8, 0.55)';
        a.lineWidth = 8;
        a.strokeRect(4, 4, w - 8, h - 8);
        mapTex.needsUpdate = true;
      };
      img.src = dataUrl;
  }

  return {
    map: mapTex,
    bumpMap: mkTex(bump, false),
    roughnessMap: mkTex(rough, false),
    aspect: w / h,
  };
}
