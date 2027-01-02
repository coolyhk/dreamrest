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
  | 'painting_louvre_masterpiece'
  | 'art_the_scream'
  | 'art_vangogh_bedroom'
  | 'art_persistence_memory'
  | 'art_the_kiss'
  | 'art_nighthawks'
  | 'art_cafe_terrace'
  | 'art_birth_of_venus'
  | 'art_creation_of_adam'
  | 'art_qingming_scroll'
  | 'art_night_watch'
  | 'art_grande_jatte'
  | 'art_arnolfini_portrait';

export const MASTERPIECE_TYPES: ReadonlySet<FurnitureType> = new Set<FurnitureType>([
  'painting_easel',
  'painting_starry_night',
  'painting_mona_lisa',
  'painting_pearl_earring',
  'painting_water_lilies',
  'painting_great_wave',
  'painting_sunflowers',
  'painting_louvre_masterpiece',
  'art_the_scream',
  'art_vangogh_bedroom',
  'art_persistence_memory',
  'art_the_kiss',
  'art_nighthawks',
  'art_cafe_terrace',
  'art_birth_of_venus',
  'art_creation_of_adam',
  'art_qingming_scroll',
  'art_night_watch',
  'art_grande_jatte',
  'art_arnolfini_portrait',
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
  let seed = 1107;
  if (type === 'painting_starry_night') seed = 1101;
  else if (type === 'painting_mona_lisa') seed = 1102;
  else if (type === 'painting_pearl_earring') seed = 1103;
  else if (type === 'painting_water_lilies') seed = 1104;
  else if (type === 'painting_great_wave') seed = 1105;
  else if (type === 'painting_sunflowers') seed = 1106;
  else if (type !== 'painting_easel' && type !== 'painting_louvre_masterpiece') {
    seed = 2100;
    for (let i = 0; i < type.length; i++) seed = (seed * 33 + type.charCodeAt(i)) % 99991;
  }
  const rand = seededRand(seed);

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

  // --- Phase 6D: +12 Brand-New Iconic Masterpiece Paintings ---

  if (type === 'art_the_scream') {
    // Munch — The Scream (fiery undulating sunset sky, dark indigo fjord, diagonal wooden bridge, anguished central figure)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.44);
    sky.addColorStop(0, '#A82618');
    sky.addColorStop(0.32, '#E0521B');
    sky.addColorStop(0.68, '#F49D2A');
    sky.addColorStop(1, '#F8D46B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.46);

    // Wavy Expressionist sunset sky bands
    const skyBands = ['#C4281C', '#F26B1D', '#F8B93B', '#8E1D16', '#FCE17D'];
    ctx.lineCap = 'round';
    for (let b = 0; b < 9; b++) {
      ctx.strokeStyle = skyBands[b % skyBands.length];
      ctx.lineWidth = 10 + (b % 3) * 4;
      const by = h * (0.05 + b * 0.044);
      ctx.beginPath();
      ctx.moveTo(-10, by);
      ctx.bezierCurveTo(w * 0.28, by - 18, w * 0.62, by + 22, w + 10, by - 8);
      ctx.stroke();
    }

    // Deep swirling indigo-blue Oslo fjord & curved ochre-black shoreline
    const fjord = ctx.createLinearGradient(0, h * 0.36, 0, h);
    fjord.addColorStop(0, '#1C3052');
    fjord.addColorStop(0.5, '#12203B');
    fjord.addColorStop(1, '#0C1426');
    ctx.fillStyle = fjord;
    ctx.fillRect(0, h * 0.38, w, h * 0.62);

    // Swirling water ripples & dark headland on right
    for (let r = 0; r < 14; r++) {
      ctx.strokeStyle = r % 2 === 0 ? 'rgba(62, 108, 152, 0.52)' : 'rgba(220, 138, 66, 0.32)';
      ctx.lineWidth = 5;
      const ry = h * (0.43 + r * 0.036);
      ctx.beginPath();
      ctx.moveTo(w * 0.12, ry);
      ctx.bezierCurveTo(w * 0.45, ry + 16, w * 0.72, ry - 18, w, ry + 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#2B231E';
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.44);
    ctx.quadraticCurveTo(w * 0.85, h * 0.39, w, h * 0.48);
    ctx.lineTo(w, h * 0.86);
    ctx.quadraticCurveTo(w * 0.78, h * 0.76, w * 0.68, h * 0.6);
    ctx.closePath();
    ctx.fill();

    // Steep diagonal wooden bridge deck & railing sweeping from bottom-right up to mid-left
    ctx.fillStyle = '#8F5B32';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.47);
    ctx.lineTo(w * 0.84, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // Perspective plank lines on bridge
    ctx.strokeStyle = '#4B2B17';
    ctx.lineWidth = 3;
    for (let p = 0; p < 8; p++) {
      ctx.beginPath();
      ctx.moveTo(0, h * (0.52 + p * 0.065));
      ctx.lineTo(w * (0.14 + p * 0.11), h);
      ctx.stroke();
    }
    // Bridge railings (3 parallel diagonal bars)
    ctx.strokeStyle = '#C97B3A';
    ctx.lineWidth = 6;
    for (const off of [0, 0.055, 0.11]) {
      ctx.beginPath();
      ctx.moveTo(0, h * (0.43 + off));
      ctx.lineTo(w * (0.94 - off * 0.9), h);
      ctx.stroke();
    }
    // Distant twin silhouettes walking on bridge
    ctx.fillStyle = '#18141E';
    ctx.fillRect(w * 0.12, h * 0.39, w * 0.04, h * 0.13);
    ctx.fillRect(w * 0.19, h * 0.41, w * 0.042, h * 0.14);

    // Iconic foreground curved anguished figure in center-bottom
    ctx.fillStyle = '#161A26';
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h);
    ctx.bezierCurveTo(w * 0.33, h * 0.78, w * 0.44, h * 0.68, w * 0.5, h * 0.66);
    ctx.bezierCurveTo(w * 0.58, h * 0.68, w * 0.66, h * 0.8, w * 0.62, h);
    ctx.closePath();
    ctx.fill();

    // Raised pale hands cupping the skull-like face
    ctx.strokeStyle = '#D9B98A';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(w * 0.41, h * 0.71);
    ctx.quadraticCurveTo(w * 0.38, h * 0.61, w * 0.43, h * 0.53);
    ctx.moveTo(w * 0.59, h * 0.71);
    ctx.quadraticCurveTo(w * 0.62, h * 0.61, w * 0.57, h * 0.53);
    ctx.stroke();

    // Iconic elongated pale-ochre head
    const headG = ctx.createRadialGradient(w * 0.5, h * 0.53, 4, w * 0.5, h * 0.56, w * 0.11);
    headG.addColorStop(0, '#F0DCB0');
    headG.addColorStop(0.7, '#C9A978');
    headG.addColorStop(1, '#7D6A4E');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.555, w * 0.088, h * 0.095, 0.06, 0, Math.PI * 2);
    ctx.fill();
    // Hollow dark eyes & wide O-shaped screaming mouth
    ctx.fillStyle = '#141219';
    ctx.beginPath();
    ctx.ellipse(w * 0.468, h * 0.532, 6, 8, -0.1, 0, Math.PI * 2);
    ctx.ellipse(w * 0.532, h * 0.532, 6, 8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.596, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (type === 'art_vangogh_bedroom') {
    // Van Gogh — Bedroom in Arles (periwinkle-blue walls, red-ochre floor, honey-wood bed on right w/ scarlet blanket, 2 yellow chairs, green window)
    // Periwinkle-blue perspective walls (left, back, right)
    ctx.fillStyle = '#6A94D4';
    ctx.fillRect(0, 0, w, h * 0.62);
    ctx.fillStyle = '#7AA6E3';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.24, h * 0.08);
    ctx.lineTo(w * 0.24, h * 0.6);
    ctx.lineTo(0, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5C82C4';
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.74, h * 0.08);
    ctx.lineTo(w * 0.74, h * 0.6);
    ctx.lineTo(w, h * 0.74);
    ctx.closePath();
    ctx.fill();

    // Warm rose-ochre wooden floorboards with bold perspective planks
    const floor = ctx.createLinearGradient(0, h * 0.58, 0, h);
    floor.addColorStop(0, '#C98A68');
    floor.addColorStop(1, '#B36E52');
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.24, h * 0.58);
    ctx.lineTo(w * 0.74, h * 0.58);
    ctx.lineTo(w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6D3E2A';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(w * (0.24 + i * 0.05), h * 0.58);
      ctx.lineTo(w * (-0.1 + i * 0.12), h);
      ctx.stroke();
    }

    // Green wooden casement window centered on back wall
    ctx.fillStyle = '#2F6E49';
    ctx.fillRect(w * 0.4, h * 0.08, w * 0.2, h * 0.34);
    ctx.fillStyle = '#C9E2D4';
    ctx.fillRect(w * 0.42, h * 0.11, w * 0.072, h * 0.27);
    ctx.fillRect(w * 0.508, h * 0.11, w * 0.072, h * 0.27);
    ctx.strokeStyle = '#214F35';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.4, h * 0.08, w * 0.2, h * 0.34);

    // Tilted framed portraits & prints along right blue wall + mirror on back-left
    ctx.fillStyle = '#4B3A28';
    ctx.fillRect(w * 0.31, h * 0.14, w * 0.06, h * 0.16);
    ctx.fillStyle = '#B7CED8';
    ctx.fillRect(w * 0.32, h * 0.155, w * 0.04, h * 0.13);
    const rightFrames = [
      { x: w * 0.78, y: h * 0.13, fw: w * 0.08, fh: h * 0.15, tilt: -0.07, bg: '#E3C88E' },
      { x: w * 0.88, y: h * 0.11, fw: w * 0.085, fh: h * 0.17, tilt: -0.09, bg: '#95B59C' },
      { x: w * 0.79, y: h * 0.32, fw: w * 0.16, fh: h * 0.13, tilt: -0.05, bg: '#D6B87A' },
    ];
    for (const f of rightFrames) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.tilt);
      ctx.fillStyle = '#5B3A1E';
      ctx.fillRect(0, 0, f.fw, f.fh);
      ctx.fillStyle = f.bg;
      ctx.fillRect(4, 4, f.fw - 8, f.fh - 8);
      ctx.restore();
    }

    // Small wooden washstand table with blue pitcher & basin under window
    ctx.fillStyle = '#C98A3A';
    ctx.fillRect(w * 0.27, h * 0.44, w * 0.14, h * 0.18);
    ctx.fillStyle = '#2B5EA8';
    ctx.beginPath();
    ctx.ellipse(w * 0.34, h * 0.42, w * 0.032, h * 0.025, 0, 0, Math.PI * 2);
    ctx.fill();

    // Two iconic golden-yellow rush-seated wooden chairs (left foreground & center-back)
    const drawYellowChair = (cx: number, cy: number, sc: number) => {
      ctx.fillStyle = '#E8B838';
      ctx.strokeStyle = '#6A4416';
      ctx.lineWidth = 2.5;
      ctx.fillRect(cx - 20 * sc, cy, 40 * sc, 24 * sc);
      ctx.strokeRect(cx - 20 * sc, cy, 40 * sc, 24 * sc);
      ctx.fillRect(cx - 20 * sc, cy - 42 * sc, 7 * sc, 66 * sc);
      ctx.fillRect(cx + 13 * sc, cy - 42 * sc, 7 * sc, 66 * sc);
      ctx.fillRect(cx - 18 * sc, cy - 36 * sc, 36 * sc, 8 * sc);
      ctx.fillRect(cx - 18 * sc, cy - 20 * sc, 36 * sc, 7 * sc);
      ctx.fillRect(cx - 18 * sc, cy + 24 * sc, 6 * sc, 28 * sc);
      ctx.fillRect(cx + 12 * sc, cy + 24 * sc, 6 * sc, 28 * sc);
    };
    drawYellowChair(w * 0.49, h * 0.56, 0.72);
    drawYellowChair(w * 0.14, h * 0.68, 1.15);

    // Iconic Honey-Wood Bed on Right with Vivid Scarlet Blanket & Cream Pillows!
    // Headboard & footboard
    ctx.fillStyle = '#D99B32';
    ctx.strokeStyle = '#5E3814';
    ctx.lineWidth = 3;
    ctx.fillRect(w * 0.57, h * 0.46, w * 0.36, h * 0.34);
    ctx.strokeRect(w * 0.57, h * 0.46, w * 0.36, h * 0.34);
    // Vivid crimson-scarlet bedspread
    ctx.fillStyle = '#C92A22';
    ctx.beginPath();
    ctx.moveTo(w * 0.56, h * 0.64);
    ctx.lineTo(w * 0.88, h * 0.53);
    ctx.lineTo(w * 0.96, h * 0.72);
    ctx.lineTo(w * 0.64, h * 0.84);
    ctx.closePath();
    ctx.fill();
    // Folded bright cream sheet & plump yellow-cream pillows
    ctx.fillStyle = '#F7EDC2';
    ctx.beginPath();
    ctx.ellipse(w * 0.81, h * 0.52, w * 0.08, h * 0.045, -0.22, 0, Math.PI * 2);
    ctx.ellipse(w * 0.72, h * 0.56, w * 0.075, h * 0.042, -0.18, 0, Math.PI * 2);
    ctx.fill();
    // Tall honey-wood footboard in front-right
    ctx.fillStyle = '#E0A338';
    ctx.fillRect(w * 0.54, h * 0.56, w * 0.08, h * 0.36);
    ctx.strokeRect(w * 0.54, h * 0.56, w * 0.08, h * 0.36);
    ctx.fillRect(w * 0.54, h * 0.76, w * 0.34, h * 0.14);
    ctx.strokeRect(w * 0.54, h * 0.76, w * 0.34, h * 0.14);

    // Expressive impasto dabs across walls & bedding
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,244,210,0.22)' : 'rgba(42,68,120,0.18)';
      ctx.fillRect(rand() * w, rand() * h * 0.58, 8 + rand() * 12, 3);
    }
    return;
  }

  if (type === 'art_persistence_memory') {
    // Dalí — The Persistence of Memory (amber-cobalt surreal sky, Catalan sea cliffs, dark desert beach, melting pocket watches & olive branch)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.42);
    sky.addColorStop(0, '#2B4C7E');
    sky.addColorStop(0.5, '#7DA3BA');
    sky.addColorStop(0.85, '#F2CF88');
    sky.addColorStop(1, '#FCE8B6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.42);

    // Calm turquoise-cobalt distant sea & glowing ochre cliffs on right
    ctx.fillStyle = '#4B7896';
    ctx.fillRect(0, h * 0.36, w, h * 0.12);
    ctx.fillStyle = '#E6B96E';
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.38);
    ctx.lineTo(w * 0.74, h * 0.24);
    ctx.lineTo(w * 0.88, h * 0.27);
    ctx.lineTo(w, h * 0.2);
    ctx.lineTo(w, h * 0.44);
    ctx.lineTo(w * 0.58, h * 0.44);
    ctx.closePath();
    ctx.fill();

    // Stark burnt-umber surreal desert beach
    const desert = ctx.createLinearGradient(0, h * 0.44, 0, h);
    desert.addColorStop(0, '#A87D4C');
    desert.addColorStop(0.45, '#5C4128');
    desert.addColorStop(1, '#2B1F16');
    ctx.fillStyle = desert;
    ctx.fillRect(0, h * 0.44, w, h * 0.56);

    // Dark geometric wooden plinth on left + dead olive branch
    ctx.fillStyle = '#2A1D15';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.54);
    ctx.lineTo(w * 0.36, h * 0.54);
    ctx.lineTo(w * 0.44, h * 0.94);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4E3826';
    ctx.fillRect(0, h * 0.52, w * 0.36, h * 0.06);

    // Bare gnarled olive tree trunk & horizontal branch
    ctx.strokeStyle = '#6E5238';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.54);
    ctx.lineTo(w * 0.18, h * 0.22);
    ctx.moveTo(w * 0.18, h * 0.33);
    ctx.quadraticCurveTo(w * 0.3, h * 0.32, w * 0.42, h * 0.3);
    ctx.stroke();

    // Surreal pale draped creature profile in center foreground
    ctx.fillStyle = '#D9CCB8';
    ctx.beginPath();
    ctx.ellipse(w * 0.57, h * 0.72, w * 0.16, h * 0.1, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Helper to draw a melting pocket watch with gold rim, pale dial & dark clock hands
    const drawMeltingWatch = (wx: number, wy: number, rx: number, ry: number, droopY: number) => {
      ctx.fillStyle = '#C7983E';
      ctx.beginPath();
      ctx.ellipse(wx, wy, rx + 4, ry + 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(wx + 2, wy + droopY, rx * 0.88 + 3, ry * 1.15 + 3, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E4EDF2';
      ctx.beginPath();
      ctx.ellipse(wx, wy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(wx + 2, wy + droopY, rx * 0.84, ry * 1.1, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1D222B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx, wy + droopY * 0.4);
      ctx.lineTo(wx + rx * 0.55, wy + droopY * 0.2);
      ctx.moveTo(wx, wy + droopY * 0.4);
      ctx.lineTo(wx - rx * 0.35, wy + droopY * 0.8);
      ctx.stroke();
    };
    // 1) Draped over olive branch
    drawMeltingWatch(w * 0.32, h * 0.33, 20, 14, 24);
    // 2) Melting off the dark plinth edge
    drawMeltingWatch(w * 0.35, h * 0.55, 24, 15, 32);
    // 3) Draped over the central pale form
    drawMeltingWatch(w * 0.55, h * 0.67, 25, 16, 26);

    // Closed orange-copper pocket watch covered in tiny ants on left ledge
    ctx.fillStyle = '#C95A22';
    ctx.beginPath();
    ctx.ellipse(w * 0.13, h * 0.78, 26, 20, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141110';
    for (let a = 0; a < 14; a++) {
      ctx.fillRect(w * 0.09 + (a % 5) * 9, h * 0.74 + Math.floor(a / 5) * 7, 3, 3);
    }
    return;
  }

  if (type === 'art_the_kiss') {
    // Klimt — The Kiss (shimmering antique gold-leaf aura, geometric black/white/gold & colorful spiral robes on flowered meadow)
    const goldBg = ctx.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.5, h * 0.65);
    goldBg.addColorStop(0, '#F6D66E');
    goldBg.addColorStop(0.55, '#B8892E');
    goldBg.addColorStop(1, '#5E4620');
    ctx.fillStyle = goldBg;
    ctx.fillRect(0, 0, w, h);

    // Shimmering gold leaf fleck texture across background
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 138, 0.42)' : 'rgba(130, 92, 24, 0.35)';
      ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 8, 4 + rand() * 8);
    }

    // Vibrant flowered meadow ledge along bottom
    ctx.fillStyle = '#3A6B36';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.82);
    ctx.quadraticCurveTo(w * 0.5, h * 0.75, w, h * 0.84);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    const flowerCols = ['#F44D5A', '#F7D34A', '#9A63D9', '#5CA8E8', '#FFF4DA'];
    for (let f = 0; f < 60; f++) {
      ctx.fillStyle = flowerCols[f % flowerCols.length];
      ctx.beginPath();
      ctx.arc(rand() * w, h * 0.8 + rand() * h * 0.19, 3.5 + rand() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Unified golden aura cloak embracing both figures
    const cloak = ctx.createLinearGradient(w * 0.25, h * 0.2, w * 0.75, h * 0.85);
    cloak.addColorStop(0, '#F5CE52');
    cloak.addColorStop(0.5, '#E4AD2E');
    cloak.addColorStop(1, '#C48A1E');
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.85);
    ctx.bezierCurveTo(w * 0.2, h * 0.45, w * 0.3, h * 0.18, w * 0.5, h * 0.18);
    ctx.bezierCurveTo(w * 0.72, h * 0.18, w * 0.78, h * 0.48, w * 0.74, h * 0.86);
    ctx.closePath();
    ctx.fill();

    // Left figure's geometric Art Nouveau black/white/gold rectangular mosaic
    const rectCols = ['#1A1614', '#F4EFE4', '#D9A432', '#3B3530'];
    for (let r = 0; r < 42; r++) {
      ctx.fillStyle = rectCols[r % rectCols.length];
      ctx.fillRect(w * (0.27 + (r % 4) * 0.06), h * (0.28 + Math.floor(r / 4) * 0.048), 16, 20);
    }
    // Right figure's ornate circular colorful floral spiral mosaic
    const orbCols = ['#D94A38', '#4E9A54', '#5A7AD4', '#E67A34', '#A64AC9'];
    for (let c = 0; c < 30; c++) {
      const cx = w * (0.52 + (c % 4) * 0.052);
      const cy = h * (0.36 + Math.floor(c / 4) * 0.062);
      ctx.fillStyle = orbCols[c % orbCols.length];
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FCE277';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 1.5);
      ctx.stroke();
    }

    // Embracing heads: darker crowned profile leaning over luminous tilted face
    ctx.fillStyle = '#33241A';
    ctx.beginPath();
    ctx.ellipse(w * 0.44, h * 0.23, w * 0.095, h * 0.075, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7DFC4';
    ctx.beginPath();
    ctx.ellipse(w * 0.56, h * 0.265, w * 0.082, h * 0.068, 0.35, 0, Math.PI * 2);
    ctx.fill();
    // Woman's auburn-gold hair & floral garland
    ctx.fillStyle = '#8A3B22';
    ctx.beginPath();
    ctx.ellipse(w * 0.61, h * 0.24, w * 0.06, h * 0.055, 0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (type === 'art_nighthawks') {
    // Hopper — Nighthawks (deep dark urban street, iconic diagonal glowing emerald-teal glass diner, warm wood counter & 4 silhouettes)
    ctx.fillStyle = '#121A1F';
    ctx.fillRect(0, 0, w, h);

    // Dark brownstone storefronts across the shadowed street (left background)
    ctx.fillStyle = '#3A2322';
    ctx.fillRect(0, h * 0.04, w * 0.44, h * 0.68);
    ctx.fillStyle = '#1F2B28';
    ctx.fillRect(0, h * 0.42, w * 0.42, h * 0.32);
    // Dark shuttered upper windows
    for (let wx = 0; wx < 4; wx++) {
      ctx.fillStyle = '#151B1E';
      ctx.fillRect(w * (0.04 + wx * 0.095), h * 0.14, w * 0.065, h * 0.19);
    }

    // Wet teal-slate sidewalk & asphalt street triangle in foreground
    ctx.fillStyle = '#243536';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.36, h * 0.74);
    ctx.lineTo(w, h * 0.94);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // Spilled warm green-yellow diner light on sidewalk
    const spill = ctx.createLinearGradient(w * 0.34, h * 0.7, w * 0.12, h);
    spill.addColorStop(0, 'rgba(214, 224, 146, 0.42)');
    spill.addColorStop(1, 'rgba(42, 62, 58, 0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(w * 0.35, h * 0.74);
    ctx.lineTo(w, h * 0.88);
    ctx.lineTo(w * 0.55, h);
    ctx.lineTo(w * 0.05, h);
    ctx.closePath();
    ctx.fill();

    // Iconic glowing curved corner diner window (bright pale chartreuse-gold interior!)
    const dinerGlow = ctx.createLinearGradient(w * 0.34, h * 0.22, w, h * 0.78);
    dinerGlow.addColorStop(0, '#D9E0A4');
    dinerGlow.addColorStop(0.5, '#F2E8A2');
    dinerGlow.addColorStop(1, '#C9CF88');
    ctx.fillStyle = dinerGlow;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.26);
    ctx.lineTo(w, h * 0.14);
    ctx.lineTo(w, h * 0.82);
    ctx.lineTo(w * 0.34, h * 0.74);
    ctx.closePath();
    ctx.fill();

    // Dark teal diner roofline & lower steel apron ("PHILLIES" banner band)
    ctx.fillStyle = '#142926';
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.26);
    ctx.lineTo(w, h * 0.12);
    ctx.lineTo(w, 0);
    ctx.lineTo(w * 0.32, h * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#244A45';
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.73);
    ctx.lineTo(w, h * 0.81);
    ctx.lineTo(w, h * 0.96);
    ctx.lineTo(w * 0.32, h * 0.84);
    ctx.closePath();
    ctx.fill();

    // Warm mahogany triangular diner counter + gleaming chrome coffee urns
    ctx.fillStyle = '#8F4724';
    ctx.beginPath();
    ctx.moveTo(w * 0.42, h * 0.62);
    ctx.lineTo(w, h * 0.56);
    ctx.lineTo(w, h * 0.74);
    ctx.lineTo(w * 0.42, h * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#D8E0E4';
    ctx.fillRect(w * 0.41, h * 0.42, w * 0.045, h * 0.14);
    ctx.fillRect(w * 0.47, h * 0.44, w * 0.04, h * 0.13);

    // 4 atmospheric figures: white-clad soda jerk + fedora man + woman in red dress + lone man in blue suit
    // Soda jerk in crisp white
    ctx.fillStyle = '#F7F5EE';
    ctx.fillRect(w * 0.55, h * 0.45, w * 0.065, h * 0.16);
    ctx.fillStyle = '#E5BE9E';
    ctx.beginPath();
    ctx.arc(w * 0.58, h * 0.41, 10, 0, Math.PI * 2);
    ctx.fill();
    // Couple on right (fedora man + crimson-dressed woman)
    ctx.fillStyle = '#222832';
    ctx.fillRect(w * 0.68, h * 0.44, w * 0.08, h * 0.22);
    ctx.fillRect(w * 0.69, h * 0.36, w * 0.06, h * 0.03);
    ctx.fillStyle = '#C93A2B';
    ctx.fillRect(w * 0.79, h * 0.46, w * 0.085, h * 0.22);
    ctx.fillStyle = '#D96B2B';
    ctx.beginPath();
    ctx.arc(w * 0.83, h * 0.42, 11, 0, Math.PI * 2);
    ctx.fill();
    // Lone figure facing counter from left
    ctx.fillStyle = '#1C2434';
    ctx.fillRect(w * 0.46, h * 0.55, w * 0.085, h * 0.21);
    return;
  }

  if (type === 'art_cafe_terrace') {
    // Van Gogh — Café Terrace at Night (deep starry indigo sky, blazing canary-yellow café awning & lantern, cobblestone lane)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, '#0D1C44');
    sky.addColorStop(0.6, '#1B377A');
    sky.addColorStop(1, '#294F9C');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Glowing Van Gogh stars in the night sky wedge
    for (const [sx, sy, sr] of [
      [w * 0.58, h * 0.1, 10],
      [w * 0.74, h * 0.16, 8],
      [w * 0.64, h * 0.24, 9],
      [w * 0.86, h * 0.09, 7],
      [w * 0.53, h * 0.19, 7],
      [w * 0.79, h * 0.28, 8],
    ]) {
      const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr * 2.2);
      sg.addColorStop(0, '#FFF8B8');
      sg.addColorStop(0.45, 'rgba(248, 214, 96, 0.72)');
      sg.addColorStop(1, 'rgba(248, 214, 96, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark blue silhouetted buildings along right lane
    ctx.fillStyle = '#182442';
    ctx.beginPath();
    ctx.moveTo(w * 0.68, h * 0.36);
    ctx.lineTo(w, h * 0.26);
    ctx.lineTo(w, h * 0.85);
    ctx.lineTo(w * 0.66, h * 0.72);
    ctx.closePath();
    ctx.fill();

    // Cobblestone lane receding toward center-back with golden light spill & blue shadows
    const street = ctx.createLinearGradient(0, h * 0.62, w, h);
    street.addColorStop(0, '#E8A838');
    street.addColorStop(0.5, '#686A8C');
    street.addColorStop(1, '#26345E');
    ctx.fillStyle = street;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.68, h * 0.62);
    ctx.lineTo(w, h * 0.82);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 216, 98, 0.45)' : 'rgba(28, 44, 88, 0.45)';
      ctx.fillRect(rand() * w, h * 0.68 + rand() * h * 0.32, 9 + rand() * 10, 4);
    }

    // Blazing canary-gold café wall & striped awning on the left!
    const cafeWall = ctx.createLinearGradient(0, h * 0.16, w * 0.56, h * 0.74);
    cafeWall.addColorStop(0, '#FFE45E');
    cafeWall.addColorStop(0.55, '#F5B52E');
    cafeWall.addColorStop(1, '#D97B1C');
    ctx.fillStyle = cafeWall;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.18);
    ctx.lineTo(w * 0.52, h * 0.38);
    ctx.lineTo(w * 0.52, h * 0.74);
    ctx.lineTo(0, h * 0.84);
    ctx.closePath();
    ctx.fill();

    // Terracotta-gold striped awning angled over terrace
    ctx.fillStyle = '#D95D24';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.14);
    ctx.lineTo(w * 0.55, h * 0.37);
    ctx.lineTo(w * 0.5, h * 0.43);
    ctx.lineTo(0, h * 0.3);
    ctx.closePath();
    ctx.fill();
    // Radiant hanging gas lantern at center of terrace
    const lg = ctx.createRadialGradient(w * 0.3, h * 0.46, 3, w * 0.3, h * 0.46, 46);
    lg.addColorStop(0, '#FFFFFF');
    lg.addColorStop(0.35, 'rgba(255, 240, 128, 0.88)');
    lg.addColorStop(1, 'rgba(255, 198, 60, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(w * 0.3, h * 0.46, 46, 0, Math.PI * 2);
    ctx.fill();

    // Cozy round terrace café tables & seated figures
    for (const [tx, ty] of [
      [w * 0.14, h * 0.72],
      [w * 0.32, h * 0.69],
      [w * 0.44, h * 0.66],
      [w * 0.22, h * 0.82],
    ]) {
      ctx.fillStyle = '#FFF5D4';
      ctx.beginPath();
      ctx.ellipse(tx, ty, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E2538';
      ctx.fillRect(tx - 16, ty - 26, 12, 24);
      ctx.fillRect(tx + 6, ty - 24, 11, 22);
    }
    return;
  }

  if (type === 'art_birth_of_venus') {
    // Botticelli — The Birth of Venus (pale rose-gold sky, turquoise scalloped sea, giant fluted shell, central Venus w/ flowing copper hair)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    sky.addColorStop(0, '#BFD9DC');
    sky.addColorStop(0.6, '#E8DFC8');
    sky.addColorStop(1, '#F6D7BE');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.56);

    // Calm turquoise Renaissance sea with golden-crested wave V-ripples
    const sea = ctx.createLinearGradient(0, h * 0.52, 0, h);
    sea.addColorStop(0, '#6BA8A4');
    sea.addColorStop(1, '#3D7878');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.52, w, h * 0.48);
    ctx.strokeStyle = 'rgba(235, 242, 228, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const rx = rand() * w;
      const ry = h * 0.56 + rand() * h * 0.4;
      ctx.beginPath();
      ctx.moveTo(rx - 10, ry);
      ctx.lineTo(rx, ry - 4);
      ctx.lineTo(rx + 10, ry);
      ctx.stroke();
    }

    // Lush emerald-olive grove & shoreline on right
    ctx.fillStyle = '#2A4A30';
    ctx.beginPath();
    ctx.moveTo(w * 0.72, h * 0.56);
    ctx.quadraticCurveTo(w * 0.85, h * 0.25, w, h * 0.16);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.74, h);
    ctx.closePath();
    ctx.fill();

    // Giant fluted cream-gold scallop shell floating at center-bottom
    ctx.fillStyle = '#E6CE9E';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.83, w * 0.19, h * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9C7D4C';
    ctx.lineWidth = 2;
    for (let r = -4; r <= 4; r++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.92);
      ctx.lineTo(w * (0.5 + r * 0.042), h * 0.75);
      ctx.stroke();
    }

    // Left: winged Zephyr & Aura drifting in cerulean cloak; Right: Hora extending rose-pink floral mantle
    ctx.fillStyle = '#6A94B8';
    ctx.beginPath();
    ctx.ellipse(w * 0.17, h * 0.36, w * 0.13, h * 0.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D96B78';
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.44);
    ctx.quadraticCurveTo(w * 0.78, h * 0.28, w * 0.88, h * 0.48);
    ctx.lineTo(w * 0.84, h * 0.86);
    ctx.lineTo(w * 0.64, h * 0.74);
    ctx.closePath();
    ctx.fill();

    // Central Venus silhouette with luminous porcelain skin & cascading golden-copper hair
    ctx.fillStyle = '#C9722E';
    ctx.beginPath();
    ctx.moveTo(w * 0.47, h * 0.19);
    ctx.bezierCurveTo(w * 0.34, h * 0.3, w * 0.32, h * 0.54, w * 0.44, h * 0.7);
    ctx.lineTo(w * 0.56, h * 0.68);
    ctx.bezierCurveTo(w * 0.62, h * 0.48, w * 0.58, h * 0.26, w * 0.52, h * 0.19);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F7E1CA';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.22, w * 0.036, h * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.54, w * 0.052, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Drifting rose petals in breeze
    ctx.fillStyle = '#F5B5C0';
    for (let p = 0; p < 18; p++) {
      ctx.beginPath();
      ctx.arc(w * 0.14 + rand() * w * 0.3, h * 0.2 + rand() * h * 0.55, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (type === 'art_creation_of_adam') {
    // Michelangelo — The Creation of Adam (aged Sistine fresco cream plaster, green-ochre hill left, crimson mantle right, outstretched fingertips!)
    const plaster = ctx.createRadialGradient(w * 0.5, h * 0.48, 20, w * 0.5, h * 0.5, w * 0.7);
    plaster.addColorStop(0, '#EFE4CE');
    plaster.addColorStop(0.7, '#D8C7A8');
    plaster.addColorStop(1, '#B39F7E');
    ctx.fillStyle = plaster;
    ctx.fillRect(0, 0, w, h);

    // Subtle fresco plaster craquelure lines
    ctx.strokeStyle = 'rgba(110, 88, 62, 0.22)';
    ctx.lineWidth = 1.2;
    for (let c = 0; c < 12; c++) {
      ctx.beginPath();
      ctx.moveTo(rand() * w, 0);
      ctx.lineTo(rand() * w, h);
      ctx.stroke();
    }

    // Rolling olive-ochre earth slope on left
    ctx.fillStyle = '#6A7B56';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.54);
    ctx.quadraticCurveTo(w * 0.24, h * 0.48, w * 0.44, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Billowing crimson-plum celestial mantle floating on right
    ctx.fillStyle = '#8F3C48';
    ctx.beginPath();
    ctx.ellipse(w * 0.78, h * 0.36, w * 0.24, h * 0.28, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5E2430';
    ctx.beginPath();
    ctx.ellipse(w * 0.81, h * 0.38, w * 0.19, h * 0.22, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Reclining Adam silhouette on left hill
    ctx.fillStyle = '#D9A77C';
    ctx.beginPath();
    ctx.ellipse(w * 0.2, h * 0.66, w * 0.13, h * 0.12, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w * 0.16, h * 0.48, 17, 0, Math.PI * 2);
    ctx.fill();

    // God reaching from billowing mantle in pale lavender tunic
    ctx.fillStyle = '#C9B4B0';
    ctx.beginPath();
    ctx.ellipse(w * 0.74, h * 0.34, w * 0.14, h * 0.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E6D6C4';
    ctx.beginPath();
    ctx.arc(w * 0.73, h * 0.26, 17, 0, Math.PI * 2);
    ctx.fill();

    // THE ICONIC OUTSTRETCHED ARMS & FINGERTIPS NEARLY TOUCHING IN CENTER!
    ctx.strokeStyle = '#D9A378';
    ctx.lineCap = 'round';
    ctx.lineWidth = 14;
    // Adam's arm reaching up-right
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h * 0.56);
    ctx.lineTo(w * 0.38, h * 0.48);
    ctx.lineTo(w * 0.475, h * 0.465);
    ctx.stroke();
    // God's arm reaching straight left
    ctx.beginPath();
    ctx.moveTo(w * 0.68, h * 0.34);
    ctx.lineTo(w * 0.57, h * 0.42);
    ctx.lineTo(w * 0.515, h * 0.445);
    ctx.stroke();
    // Warm divine spark glow between the two fingertips
    const spark = ctx.createRadialGradient(w * 0.495, h * 0.455, 1, w * 0.495, h * 0.455, 22);
    spark.addColorStop(0, 'rgba(255, 248, 200, 0.85)');
    spark.addColorStop(1, 'rgba(255, 248, 200, 0)');
    ctx.fillStyle = spark;
    ctx.beginPath();
    ctx.arc(w * 0.495, h * 0.455, 22, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (type === 'art_qingming_scroll') {
    // Zhang Zeduan — Along the River During the Qingming Festival (antique Song silk scroll, Rainbow Bridge over Bian River, wooden boats, pavilions)
    const silk = ctx.createLinearGradient(0, 0, w, h);
    silk.addColorStop(0, '#DFCEAA');
    silk.addColorStop(0.5, '#D4BF94');
    silk.addColorStop(1, '#C4AD7E');
    ctx.fillStyle = silk;
    ctx.fillRect(0, 0, w, h);

    // Misty winding Bian River slicing diagonally across the scroll
    ctx.fillStyle = '#B8BEA8';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.bezierCurveTo(w * 0.3, h * 0.52, w * 0.62, h * 0.48, w, h * 0.26);
    ctx.lineTo(w, h * 0.64);
    ctx.bezierCurveTo(w * 0.64, h * 0.78, w * 0.32, h * 0.86, 0, h);
    ctx.closePath();
    ctx.fill();

    // Ink-wash Song hills & willow trees along riverbanks
    ctx.fillStyle = '#738262';
    for (const [tx, ty, tr] of [
      [w * 0.1, h * 0.34, 28],
      [w * 0.24, h * 0.28, 24],
      [w * 0.78, h * 0.22, 26],
      [w * 0.9, h * 0.72, 28],
      [w * 0.15, h * 0.88, 24],
    ]) {
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Traditional grey-tiled Song teahouses & market rooftops on both banks
    const drawPavilion = (px: number, py: number, pw: number, ph: number) => {
      ctx.fillStyle = '#9C7E58';
      ctx.fillRect(px, py + ph * 0.4, pw, ph * 0.6);
      ctx.fillStyle = '#4B4B48';
      ctx.beginPath();
      ctx.moveTo(px - 8, py + ph * 0.44);
      ctx.lineTo(px + pw * 0.18, py);
      ctx.lineTo(px + pw * 0.82, py);
      ctx.lineTo(px + pw + 8, py + ph * 0.44);
      ctx.closePath();
      ctx.fill();
    };
    drawPavilion(w * 0.05, h * 0.4, w * 0.18, h * 0.18);
    drawPavilion(w * 0.26, h * 0.3, w * 0.15, h * 0.16);
    drawPavilion(w * 0.66, h * 0.14, w * 0.2, h * 0.18);
    drawPavilion(w * 0.64, h * 0.74, w * 0.22, h * 0.2);

    // ICONIC ARCHED TIMBER RAINBOW BRIDGE (虹橋) spanning the river center!
    ctx.strokeStyle = '#5B3A1E';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.72);
    ctx.quadraticCurveTo(w * 0.5, h * 0.32, w * 0.72, h * 0.68);
    ctx.stroke();
    ctx.strokeStyle = '#B87A3E';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.66);
    ctx.quadraticCurveTo(w * 0.5, h * 0.26, w * 0.72, h * 0.62);
    ctx.stroke();

    // Wooden cargo boats passing under the Rainbow Bridge + bustling tiny figures
    for (const [bx, by] of [
      [w * 0.2, h * 0.76],
      [w * 0.5, h * 0.66],
      [w * 0.8, h * 0.46],
    ]) {
      ctx.fillStyle = '#6B4828';
      ctx.beginPath();
      ctx.ellipse(bx, by, 30, 9, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9C7E54';
      ctx.fillRect(bx - 12, by - 12, 22, 10);
    }
    // Red imperial collector's seal stamp in upper-left corner!
    ctx.fillStyle = '#B52A22';
    ctx.fillRect(w * 0.04, h * 0.08, 18, 28);
    ctx.strokeStyle = '#DFCEAA';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w * 0.04 + 3, h * 0.08 + 3, 12, 22);
    return;
  }

  if (type === 'art_night_watch') {
    // Rembrandt — The Night Watch (chiaroscuro dark-amber archway, Captain in black w/ red sash, Lieutenant in butter-gold, radiant girl, diagonal pikes)
    const bg = ctx.createRadialGradient(w * 0.48, h * 0.58, 24, w * 0.5, h * 0.5, w * 0.62);
    bg.addColorStop(0, '#594122');
    bg.addColorStop(0.55, '#261B12');
    bg.addColorStop(1, '#100C09');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle stone archway behind militia company
    ctx.strokeStyle = 'rgba(130, 98, 56, 0.35)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.42, w * 0.24, Math.PI, 0);
    ctx.stroke();

    // Diagonal Dutch pikes & flag standard slicing upper dark backdrop
    ctx.strokeStyle = '#8F7146';
    ctx.lineWidth = 3;
    for (const [x1, y1, x2, y2] of [
      [w * 0.14, h * 0.55, w * 0.22, h * 0.06],
      [w * 0.28, h * 0.52, w * 0.32, h * 0.08],
      [w * 0.66, h * 0.48, w * 0.88, h * 0.06],
      [w * 0.72, h * 0.54, w * 0.94, h * 0.14],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Background civic guardsmen in warm umber & crimson coats
    ctx.fillStyle = '#5E241C';
    ctx.fillRect(w * 0.16, h * 0.46, w * 0.12, h * 0.48);
    ctx.fillStyle = '#382B20';
    ctx.fillRect(w * 0.74, h * 0.48, w * 0.16, h * 0.48);

    // Luminous golden girl in mid-left spotlight!
    const girlGlow = ctx.createRadialGradient(w * 0.32, h * 0.62, 4, w * 0.32, h * 0.62, 46);
    girlGlow.addColorStop(0, '#FFF1B8');
    girlGlow.addColorStop(0.55, 'rgba(235, 196, 98, 0.72)');
    girlGlow.addColorStop(1, 'rgba(235, 196, 98, 0)');
    ctx.fillStyle = girlGlow;
    ctx.beginPath();
    ctx.arc(w * 0.32, h * 0.62, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2D67B';
    ctx.fillRect(w * 0.29, h * 0.56, w * 0.065, h * 0.26);

    // Captain Frans Banninck Cocq (center-left in dramatic black doublet, white ruff & vivid scarlet sash!)
    ctx.fillStyle = '#121114';
    ctx.fillRect(w * 0.39, h * 0.38, w * 0.12, h * 0.56);
    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.ellipse(w * 0.45, h * 0.42, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C92C22';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(w * 0.41, h * 0.46);
    ctx.lineTo(w * 0.5, h * 0.64);
    ctx.stroke();
    ctx.fillStyle = '#E0B589';
    ctx.beginPath();
    ctx.arc(w * 0.45, h * 0.36, 13, 0, Math.PI * 2);
    ctx.fill();

    // Lieutenant Willem van Ruytenburch (center-right in radiant butter-yellow coat & white sash!)
    ctx.fillStyle = '#F0C95A';
    ctx.fillRect(w * 0.54, h * 0.42, w * 0.12, h * 0.52);
    ctx.strokeStyle = '#F7F3E4';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(w * 0.55, h * 0.48);
    ctx.lineTo(w * 0.64, h * 0.66);
    ctx.stroke();
    ctx.fillStyle = '#E8C296';
    ctx.beginPath();
    ctx.arc(w * 0.6, h * 0.38, 13, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (type === 'art_grande_jatte') {
    // Seurat — A Sunday Afternoon on the Island of La Grande Jatte (sunlit pointillist emerald lawn, shaded foreground, cerulean Seine w/ sailboats, parasols)
    // Pale sunlit sky & sparkling cerulean Seine River on upper-left
    ctx.fillStyle = '#B8D4E6';
    ctx.fillRect(0, 0, w, h * 0.22);
    ctx.fillStyle = '#4B82B8';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.16);
    ctx.lineTo(w * 0.56, h * 0.22);
    ctx.lineTo(w * 0.26, h * 0.56);
    ctx.lineTo(0, h * 0.62);
    ctx.closePath();
    ctx.fill();
    // Crisp white sailboats on the Seine
    ctx.fillStyle = '#FFFDF5';
    for (const [sx, sy, sz] of [
      [w * 0.12, h * 0.26, 18],
      [w * 0.28, h * 0.28, 14],
      [w * 0.4, h * 0.24, 10],
    ]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy - sz);
      ctx.lineTo(sx + sz * 0.6, sy);
      ctx.lineTo(sx - sz * 0.2, sy);
      ctx.closePath();
      ctx.fill();
    }

    // Sunlit chartreuse-emerald riverbank park & cool violet-green foreground shadow
    ctx.fillStyle = '#9BC458';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.6);
    ctx.lineTo(w * 0.54, h * 0.2);
    ctx.lineTo(w, h * 0.22);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3C6446';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.45, h * 0.68, w, h * 0.8);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Lush park tree canopies along top-right
    for (const [tx, ty, tr] of [
      [w * 0.62, h * 0.12, 48],
      [w * 0.84, h * 0.1, 56],
      [w * 0.96, h * 0.2, 44],
    ]) {
      ctx.fillStyle = '#3E7A44';
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iconic Victorian strollers with bustle skirts, top hats & parasols!
    // Right foreground couple (tall dark silhouette + crimson parasol)
    ctx.fillStyle = '#242336';
    ctx.fillRect(w * 0.74, h * 0.36, w * 0.06, h * 0.54);
    ctx.fillRect(w * 0.75, h * 0.27, w * 0.04, h * 0.09);
    ctx.fillStyle = '#3B3452';
    ctx.beginPath();
    ctx.moveTo(w * 0.83, h * 0.44);
    ctx.lineTo(w * 0.96, h * 0.92);
    ctx.lineTo(w * 0.8, h * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#B83434';
    ctx.beginPath();
    ctx.arc(w * 0.88, h * 0.36, 28, Math.PI, 0);
    ctx.fill();

    // Center white-dressed mother & child holding bright red parasol
    ctx.fillStyle = '#F7F3E8';
    ctx.fillRect(w * 0.48, h * 0.44, w * 0.06, h * 0.34);
    ctx.fillStyle = '#E0483E';
    ctx.beginPath();
    ctx.arc(w * 0.51, h * 0.38, 22, Math.PI, 0);
    ctx.fill();
    // Reclining man on left foreground
    ctx.fillStyle = '#2C3848';
    ctx.beginPath();
    ctx.ellipse(w * 0.22, h * 0.82, 42, 20, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Pointillist colored dot texture across entire canvas!
    const dots = ['#F7DC6F', '#6AC46A', '#4B82C4', '#E86E58', '#FFF8DC', '#395A42'];
    for (let d = 0; d < 280; d++) {
      ctx.fillStyle = dots[d % dots.length];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(rand() * w, rand() * h, 3, 3);
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (type === 'art_arnolfini_portrait') {
    // Van Eyck — The Arnolfini Portrait (Flemish interior, crimson bed right, brass chandelier, convex mirror, black-hatted groom & emerald-gowned bride)
    // Rich warm umber Flemish wood-paneled chamber
    const room = ctx.createLinearGradient(0, 0, 0, h);
    room.addColorStop(0, '#36271C');
    room.addColorStop(0.65, '#4A3626');
    room.addColorStop(1, '#785A3E');
    ctx.fillStyle = room;
    ctx.fillRect(0, 0, w, h);

    // Tall leaded window on far left casting cool northern daylight
    ctx.fillStyle = '#9BBAD0';
    ctx.fillRect(w * 0.02, h * 0.14, w * 0.12, h * 0.36);

    // Rich crimson-scarlet four-poster canopy bed along right wall
    ctx.fillStyle = '#A62422';
    ctx.fillRect(w * 0.74, h * 0.16, w * 0.26, h * 0.64);
    ctx.fillStyle = '#731716';
    ctx.fillRect(w * 0.78, h * 0.3, w * 0.22, h * 0.5);

    // Ornate golden brass six-branch Flemish chandelier hanging top-center
    ctx.strokeStyle = '#E0B84C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h * 0.24);
    ctx.moveTo(w * 0.36, h * 0.18);
    ctx.quadraticCurveTo(w * 0.5, h * 0.25, w * 0.64, h * 0.18);
    ctx.stroke();
    ctx.fillStyle = '#FFF6C8';
    ctx.beginPath();
    ctx.arc(w * 0.4, h * 0.15, 4, 0, Math.PI * 2);
    ctx.fill();

    // Iconic round convex mirror centered on back wall
    ctx.fillStyle = '#8F6A32';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.43, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8AA8B8';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.43, 14, 0, Math.PI * 2);
    ctx.fill();

    // Giovanni Arnolfini (left: tall dark plum-black fur-trimmed cloak & dramatic wide black hat)
    ctx.fillStyle = '#1E161A';
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.88);
    ctx.lineTo(w * 0.24, h * 0.36);
    ctx.lineTo(w * 0.42, h * 0.38);
    ctx.lineTo(w * 0.44, h * 0.88);
    ctx.closePath();
    ctx.fill();
    // Wide Flemish black hat + pale face
    ctx.fillStyle = '#121014';
    ctx.beginPath();
    ctx.ellipse(w * 0.33, h * 0.26, w * 0.13, h * 0.055, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EBD0B0';
    ctx.beginPath();
    ctx.ellipse(w * 0.33, h * 0.33, w * 0.052, h * 0.048, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bride (right: luminous emerald-green pleated wool gown with white ruffled headdress!)
    ctx.fillStyle = '#247A46';
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h * 0.9);
    ctx.bezierCurveTo(w * 0.46, h * 0.56, w * 0.56, h * 0.42, w * 0.66, h * 0.42);
    ctx.bezierCurveTo(w * 0.82, h * 0.46, w * 0.86, h * 0.7, w * 0.84, h * 0.92);
    ctx.closePath();
    ctx.fill();
    // Bright emerald highlight folds
    ctx.fillStyle = '#3DA662';
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.66, w * 0.09, h * 0.16, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Crisp white linen veil + pale face
    ctx.fillStyle = '#F7F3EA';
    ctx.beginPath();
    ctx.ellipse(w * 0.67, h * 0.35, w * 0.088, h * 0.06, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F0D5B8';
    ctx.beginPath();
    ctx.ellipse(w * 0.66, h * 0.37, w * 0.048, h * 0.046, 0, 0, Math.PI * 2);
    ctx.fill();

    // Joined hands at center + tiny fluffy brown terrier dog at bottom center!
    ctx.fillStyle = '#EBD0B0';
    ctx.beginPath();
    ctx.ellipse(w * 0.48, h * 0.56, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9C724A';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.87, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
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

const LANDSCAPE_MASTERPIECES: ReadonlySet<MasterpieceType> = new Set<MasterpieceType>([
  'painting_water_lilies',
  'painting_great_wave',
  'painting_louvre_masterpiece',
  'art_vangogh_bedroom',
  'art_persistence_memory',
  'art_nighthawks',
  'art_birth_of_venus',
  'art_creation_of_adam',
  'art_qingming_scroll',
  'art_night_watch',
  'art_grande_jatte',
]);

const SWIRL_IMPASTO_MASTERPIECES: ReadonlySet<MasterpieceType> = new Set<MasterpieceType>([
  'painting_starry_night',
  'painting_sunflowers',
  'art_the_scream',
  'art_vangogh_bedroom',
  'art_cafe_terrace',
  'art_the_kiss',
  'art_grande_jatte',
]);

export function createMasterpieceTextureSet(type: MasterpieceType): MasterpieceTextureSet {
  const isLandscape = LANDSCAPE_MASTERPIECES.has(type);
  const w = isLandscape ? 512 : 384;
  const h = isLandscape ? 320 : 480;

  const [ac, a] = createCanvas(w, h);
  // Instant warm canvas underpainting before oil painting finishes decoding
  a.fillStyle = '#2c2017';
  a.fillRect(0, 0, w, h);
  drawMasterpieceToContext(a, type, w, h);
  // Subtle museum varnish edge shadow so procedural oil canvases sit cleanly recessed inside frames
  a.strokeStyle = 'rgba(28, 16, 8, 0.45)';
  a.lineWidth = 8;
  a.strokeRect(4, 4, w - 8, h - 8);

  let seed = 137;
  for (let i = 0; i < type.length; i++) seed = (seed * 31 + type.charCodeAt(i)) % 9973;

  const { bump, rough } = paintCanvasWeaveAndImpasto(
    256,
    256,
    seed,
    SWIRL_IMPASTO_MASTERPIECES.has(type)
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
