import * as THREE from 'three';
import { applySelectiveOutline } from '../palette';

export interface DishSpriteBank {
  atlas: THREE.CanvasTexture;
  uvs: Record<string, { u0: number; v0: number; du: number; dv: number }>;
  dataUrls: Record<string, string>;
}

const DISH_IDS = [
  'corn_soup',
  'caesar_salad',
  'beef_stew_soup',
  'omurice',
  'pork_curry',
  'bolognese',
  'shrimp_gratin',
  'squid_ink_pasta',
  'hamburg_steak',
  'fried_chicken',
  'ginger_pork',
  'fried_shrimp',
  'sirloin_steak',
  'chef_meat',
  'caramel_pudding',
  'tiramisu',
  'coffee_tea',
  'draft_beer',
  'white_wine',
  'red_wine',
  'dream_wagyu',
  'jp_nigiri_sushi',
  'jp_sashimi_moriawase',
  'jp_ebi_tempura',
  'jp_wagyu_teppanyaki',
  'jp_unagi_don',
  'jp_ramen_tonkotsu',
  'jp_matcha_parfait',
  'jp_junmai_sake',
  'jp_omakase_dream',
  'res_truffle_filet',
  'res_lobster_uni_pasta',
  'res_duck_confit',
  'res_aburi_wagyu_sushi',
  'res_king_crab_teppan',
  'res_gold_souffle',
  'jp_green_tea',
  'meta_demiglace_signature',
  'dirty_plate',
];

function drawPlate(ctx: CanvasRenderingContext2D, ox: number, oy: number, rim = '#E0D6C8'): void {
  ctx.fillStyle = rim;
  ctx.fillRect(ox + 2, oy + 7, 12, 6);
  ctx.fillStyle = '#FFF9F0';
  ctx.fillRect(ox + 3, oy + 6, 10, 5);
  ctx.fillStyle = '#F2E9DB';
  ctx.fillRect(ox + 4, oy + 8, 8, 3);
}

function drawDishIcon(ctx: CanvasRenderingContext2D, id: string, ox: number, oy: number): void {
  switch (id) {
    case 'corn_soup':
      ctx.fillStyle = '#E8DFD0';
      ctx.fillRect(ox + 3, oy + 6, 10, 7);
      ctx.fillStyle = '#F7C948';
      ctx.fillRect(ox + 4, oy + 7, 8, 3);
      ctx.fillStyle = '#FFF1A6';
      ctx.fillRect(ox + 6, oy + 7, 2, 1);
      break;
    case 'caesar_salad':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#3C8C47';
      ctx.fillRect(ox + 4, oy + 5, 8, 5);
      ctx.fillStyle = '#6CC265';
      ctx.fillRect(ox + 5, oy + 4, 6, 3);
      ctx.fillStyle = '#E8C587';
      ctx.fillRect(ox + 6, oy + 6, 2, 2);
      ctx.fillRect(ox + 9, oy + 5, 2, 2);
      break;
    case 'beef_stew_soup':
      ctx.fillStyle = '#D8CFC2';
      ctx.fillRect(ox + 3, oy + 6, 10, 7);
      ctx.fillStyle = '#7A3326';
      ctx.fillRect(ox + 4, oy + 7, 8, 3);
      ctx.fillStyle = '#E07F38';
      ctx.fillRect(ox + 5, oy + 7, 2, 2);
      break;
    case 'omurice':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#F5C942';
      ctx.fillRect(ox + 4, oy + 5, 8, 5);
      ctx.fillStyle = '#FCE37E';
      ctx.fillRect(ox + 5, oy + 4, 6, 2);
      // Iconic ketchup zig-zag!
      ctx.fillStyle = '#D9342B';
      ctx.fillRect(ox + 5, oy + 6, 6, 1);
      ctx.fillRect(ox + 6, oy + 7, 2, 1);
      ctx.fillRect(ox + 9, oy + 7, 2, 1);
      break;
    case 'pork_curry':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#FFF9EE';
      ctx.fillRect(ox + 4, oy + 5, 4, 4);
      ctx.fillStyle = '#9C5B1A';
      ctx.fillRect(ox + 7, oy + 5, 5, 5);
      ctx.fillStyle = '#C47B2B';
      ctx.fillRect(ox + 8, oy + 6, 3, 2);
      break;
    case 'bolognese':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#F2C96B';
      ctx.fillRect(ox + 4, oy + 5, 8, 5);
      ctx.fillStyle = '#C9382B';
      ctx.fillRect(ox + 5, oy + 4, 6, 4);
      ctx.fillStyle = '#4B9C47';
      ctx.fillRect(ox + 7, oy + 4, 2, 1);
      break;
    case 'shrimp_gratin':
      ctx.fillStyle = '#8F3E28';
      ctx.fillRect(ox + 2, oy + 6, 12, 6);
      ctx.fillStyle = '#F5CF6B';
      ctx.fillRect(ox + 3, oy + 6, 10, 4);
      ctx.fillStyle = '#F0754D';
      ctx.fillRect(ox + 5, oy + 5, 3, 2);
      ctx.fillRect(ox + 9, oy + 6, 2, 2);
      break;
    case 'squid_ink_pasta':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#2B2D36';
      ctx.fillRect(ox + 4, oy + 5, 8, 5);
      ctx.fillStyle = '#535869';
      ctx.fillRect(ox + 6, oy + 5, 4, 2);
      ctx.fillStyle = '#E0483E';
      ctx.fillRect(ox + 7, oy + 6, 2, 1);
      break;
    case 'hamburg_steak':
      // Classic wooden sizzling skillet
      ctx.fillStyle = '#4F3424';
      ctx.fillRect(ox + 2, oy + 7, 12, 6);
      ctx.fillStyle = '#2F3036';
      ctx.fillRect(ox + 3, oy + 6, 10, 5);
      ctx.fillStyle = '#733824';
      ctx.fillRect(ox + 4, oy + 5, 7, 4);
      ctx.fillStyle = '#4A1F14';
      ctx.fillRect(ox + 5, oy + 5, 5, 2);
      ctx.fillStyle = '#E09234';
      ctx.fillRect(ox + 11, oy + 6, 2, 2);
      break;
    case 'fried_chicken':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#C97B2E';
      ctx.fillRect(ox + 4, oy + 4, 6, 5);
      ctx.fillStyle = '#E8A846';
      ctx.fillRect(ox + 5, oy + 4, 5, 3);
      ctx.fillStyle = '#F5E4C8';
      ctx.fillRect(ox + 10, oy + 6, 3, 2);
      ctx.fillStyle = '#4AA14B';
      ctx.fillRect(ox + 3, oy + 7, 2, 2);
      break;
    case 'ginger_pork':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#B86E3B';
      ctx.fillRect(ox + 4, oy + 5, 7, 4);
      ctx.fillStyle = '#6CC265';
      ctx.fillRect(ox + 10, oy + 5, 3, 4);
      break;
    case 'fried_shrimp':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#E89B2E';
      ctx.fillRect(ox + 4, oy + 5, 8, 2);
      ctx.fillRect(ox + 5, oy + 8, 7, 2);
      ctx.fillStyle = '#D94234';
      ctx.fillRect(ox + 3, oy + 5, 2, 2);
      ctx.fillRect(ox + 4, oy + 8, 2, 2);
      break;
    case 'sirloin_steak':
      drawPlate(ctx, ox, oy, '#D4B474');
      ctx.fillStyle = '#692C22';
      ctx.fillRect(ox + 3, oy + 5, 10, 5);
      ctx.fillStyle = '#9E4434';
      ctx.fillRect(ox + 4, oy + 5, 8, 3);
      ctx.fillStyle = '#381611';
      ctx.fillRect(ox + 5, oy + 5, 1, 3);
      ctx.fillRect(ox + 8, oy + 5, 1, 3);
      ctx.fillStyle = '#F7DC79';
      ctx.fillRect(ox + 7, oy + 4, 2, 2); // herb butter!
      break;
    case 'chef_meat':
      drawPlate(ctx, ox, oy, '#D4B474');
      ctx.fillStyle = '#591D20';
      ctx.fillRect(ox + 3, oy + 6, 10, 5);
      ctx.fillStyle = '#8C2F33';
      ctx.fillRect(ox + 5, oy + 4, 6, 4);
      ctx.fillStyle = '#E08238';
      ctx.fillRect(ox + 3, oy + 7, 2, 2);
      ctx.fillStyle = '#52A34C';
      ctx.fillRect(ox + 10, oy + 6, 2, 2);
      break;
    case 'caramel_pudding':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#F5CC5B';
      ctx.fillRect(ox + 5, oy + 5, 6, 5);
      ctx.fillStyle = '#733818';
      ctx.fillRect(ox + 5, oy + 4, 6, 2);
      ctx.fillStyle = '#D93B34';
      ctx.fillRect(ox + 7, oy + 2, 2, 2);
      break;
    case 'tiramisu':
      drawPlate(ctx, ox, oy);
      ctx.fillStyle = '#FFF7E8';
      ctx.fillRect(ox + 4, oy + 6, 8, 4);
      ctx.fillStyle = '#6E4229';
      ctx.fillRect(ox + 4, oy + 4, 8, 2);
      ctx.fillRect(ox + 4, oy + 7, 8, 1);
      break;
    case 'coffee_tea':
      ctx.fillStyle = '#E8DFD0';
      ctx.fillRect(ox + 4, oy + 6, 8, 6);
      ctx.fillStyle = '#52301B';
      ctx.fillRect(ox + 5, oy + 6, 6, 2);
      ctx.fillStyle = '#E8DFD0';
      ctx.fillRect(ox + 12, oy + 7, 2, 3);
      break;
    case 'draft_beer':
      ctx.fillStyle = '#E8A828';
      ctx.fillRect(ox + 5, oy + 5, 6, 8);
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(ox + 5, oy + 3, 6, 3);
      ctx.fillStyle = '#E8DFD0';
      ctx.fillRect(ox + 11, oy + 6, 2, 4);
      break;
    case 'white_wine':
      ctx.fillStyle = '#DCE8E6';
      ctx.fillRect(ox + 7, oy + 8, 2, 5);
      ctx.fillRect(ox + 5, oy + 12, 6, 1);
      ctx.fillStyle = '#F7E799';
      ctx.fillRect(ox + 5, oy + 4, 6, 4);
      break;
    case 'red_wine':
      ctx.fillStyle = '#DCE8E6';
      ctx.fillRect(ox + 7, oy + 8, 2, 5);
      ctx.fillRect(ox + 5, oy + 12, 6, 1);
      ctx.fillStyle = '#9E1F32';
      ctx.fillRect(ox + 5, oy + 4, 6, 4);
      break;
    case 'dream_wagyu':
      drawPlate(ctx, ox, oy, '#F5D882');
      ctx.fillStyle = '#6E2620';
      ctx.fillRect(ox + 3, oy + 4, 10, 6);
      ctx.fillStyle = '#B84A42';
      ctx.fillRect(ox + 4, oy + 5, 8, 3);
      ctx.fillStyle = '#F5D882'; // gold leaf!
      ctx.fillRect(ox + 6, oy + 4, 4, 2);
      ctx.fillRect(ox + 10, oy + 2, 2, 2); // sparkle
      break;
    case 'jp_nigiri_sushi':
    case 'res_aburi_wagyu_sushi':
      // Wooden geta sushi board + twin nigiri!
      ctx.fillStyle = '#C99860';
      ctx.fillRect(ox + 2, oy + 9, 12, 4);
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(ox + 3, oy + 6, 4, 3);
      ctx.fillRect(ox + 9, oy + 6, 4, 3);
      ctx.fillStyle = id === 'res_aburi_wagyu_sushi' ? '#8C3224' : '#F26B4E';
      ctx.fillRect(ox + 3, oy + 5, 4, 2);
      ctx.fillStyle = id === 'res_aburi_wagyu_sushi' ? '#F5D378' : '#E83A3A';
      ctx.fillRect(ox + 9, oy + 5, 4, 2);
      ctx.fillStyle = '#2B5932';
      ctx.fillRect(ox + 7, oy + 8, 2, 1);
      break;
    case 'jp_sashimi_moriawase':
      ctx.fillStyle = '#2C2420';
      ctx.fillRect(ox + 2, oy + 7, 12, 6);
      ctx.fillStyle = '#4B9C47';
      ctx.fillRect(ox + 3, oy + 8, 10, 4);
      ctx.fillStyle = '#F57A5B';
      ctx.fillRect(ox + 3, oy + 6, 4, 3);
      ctx.fillStyle = '#D93B48';
      ctx.fillRect(ox + 8, oy + 6, 4, 3);
      ctx.fillStyle = '#FFF5E6';
      ctx.fillRect(ox + 6, oy + 5, 3, 2);
      break;
    case 'jp_ebi_tempura':
      drawPlate(ctx, ox, oy, '#384654');
      ctx.fillStyle = '#F0B848';
      ctx.fillRect(ox + 3, oy + 5, 9, 4);
      ctx.fillStyle = '#F7DA7E';
      ctx.fillRect(ox + 4, oy + 4, 7, 3);
      ctx.fillStyle = '#E0483E'; // shrimp tails
      ctx.fillRect(ox + 11, oy + 5, 2, 2);
      ctx.fillRect(ox + 10, oy + 8, 2, 2);
      break;
    case 'jp_wagyu_teppanyaki':
    case 'res_king_crab_teppan':
      // Cast iron sizzling teppan skillet
      ctx.fillStyle = '#2B2B30';
      ctx.fillRect(ox + 2, oy + 7, 12, 6);
      ctx.fillStyle = id === 'res_king_crab_teppan' ? '#E8543E' : '#7A2A22';
      ctx.fillRect(ox + 3, oy + 5, 8, 5);
      ctx.fillStyle = id === 'res_king_crab_teppan' ? '#FFF0D4' : '#B84A42';
      ctx.fillRect(ox + 4, oy + 6, 6, 2);
      ctx.fillStyle = '#F5C442';
      ctx.fillRect(ox + 11, oy + 6, 2, 3);
      break;
    case 'jp_unagi_don':
      ctx.fillStyle = '#2B1614';
      ctx.fillRect(ox + 2, oy + 6, 12, 7);
      ctx.fillStyle = '#A62B24';
      ctx.fillRect(ox + 3, oy + 7, 10, 5);
      ctx.fillStyle = '#8F461E';
      ctx.fillRect(ox + 4, oy + 5, 8, 4);
      ctx.fillStyle = '#D99338';
      ctx.fillRect(ox + 5, oy + 6, 6, 1);
      break;
    case 'jp_ramen_tonkotsu':
      ctx.fillStyle = '#242022';
      ctx.fillRect(ox + 2, oy + 6, 12, 7);
      ctx.fillStyle = '#F2DFB6';
      ctx.fillRect(ox + 3, oy + 6, 10, 4);
      ctx.fillStyle = '#B86A42';
      ctx.fillRect(ox + 4, oy + 5, 4, 3);
      ctx.fillStyle = '#FFF8E8';
      ctx.fillRect(ox + 9, oy + 5, 3, 3);
      ctx.fillStyle = '#F29F38';
      ctx.fillRect(ox + 10, oy + 6, 1, 1);
      break;
    case 'jp_matcha_parfait':
      ctx.fillStyle = '#D9EEF5';
      ctx.fillRect(ox + 5, oy + 7, 6, 7);
      ctx.fillStyle = '#4E8C44';
      ctx.fillRect(ox + 4, oy + 4, 8, 4);
      ctx.fillStyle = '#82C46C';
      ctx.fillRect(ox + 5, oy + 3, 6, 2);
      ctx.fillStyle = '#FFF9F0';
      ctx.fillRect(ox + 6, oy + 2, 3, 2);
      break;
    case 'jp_junmai_sake':
      ctx.fillStyle = '#E8EEF2';
      ctx.fillRect(ox + 5, oy + 3, 4, 10);
      ctx.fillStyle = '#38649C';
      ctx.fillRect(ox + 5, oy + 8, 4, 3);
      ctx.fillStyle = '#F5F0E4';
      ctx.fillRect(ox + 10, oy + 9, 3, 4);
      break;
    case 'jp_omakase_dream':
      ctx.fillStyle = '#211412';
      ctx.fillRect(ox + 2, oy + 6, 12, 7);
      ctx.fillStyle = '#F5D378';
      ctx.fillRect(ox + 2, oy + 6, 12, 1);
      ctx.fillStyle = '#F26B4E';
      ctx.fillRect(ox + 3, oy + 7, 4, 3);
      ctx.fillStyle = '#FFF5D6';
      ctx.fillRect(ox + 8, oy + 7, 5, 3);
      ctx.fillStyle = '#D93B48';
      ctx.fillRect(ox + 9, oy + 5, 3, 2);
      break;
    case 'res_truffle_filet':
    case 'res_duck_confit':
      drawPlate(ctx, ox, oy, '#F5D882');
      ctx.fillStyle = id === 'res_truffle_filet' ? '#59201B' : '#A65424';
      ctx.fillRect(ox + 4, oy + 5, 8, 5);
      ctx.fillStyle = '#241B19';
      ctx.fillRect(ox + 6, oy + 4, 4, 2);
      ctx.fillStyle = '#E89B38';
      ctx.fillRect(ox + 10, oy + 7, 2, 2);
      break;
    case 'res_lobster_uni_pasta':
      drawPlate(ctx, ox, oy, '#F5D882');
      ctx.fillStyle = '#F5CF6B';
      ctx.fillRect(ox + 3, oy + 6, 10, 4);
      ctx.fillStyle = '#E84A38';
      ctx.fillRect(ox + 4, oy + 4, 6, 3);
      ctx.fillStyle = '#F5A623';
      ctx.fillRect(ox + 9, oy + 5, 3, 2);
      break;
    case 'res_gold_souffle':
      drawPlate(ctx, ox, oy, '#F5D882');
      ctx.fillStyle = '#E8B858';
      ctx.fillRect(ox + 4, oy + 4, 8, 6);
      ctx.fillStyle = '#FFF0B8';
      ctx.fillRect(ox + 5, oy + 3, 6, 2);
      ctx.fillStyle = '#F5D378';
      ctx.fillRect(ox + 7, oy + 2, 2, 2);
      break;
    case 'jp_green_tea':
      // Wooden saucer + ceramic teacup filled with jade matcha-gyokuro tea
      ctx.fillStyle = '#734C2C';
      ctx.fillRect(ox + 3, oy + 11, 10, 2);
      ctx.fillStyle = '#48362B';
      ctx.fillRect(ox + 4, oy + 5, 8, 6);
      ctx.fillStyle = '#6B5040';
      ctx.fillRect(ox + 5, oy + 5, 6, 5);
      ctx.fillStyle = '#7AB84B';
      ctx.fillRect(ox + 5, oy + 6, 6, 2);
      ctx.fillStyle = '#B4E37D';
      ctx.fillRect(ox + 6, oy + 6, 2, 1);
      break;
    case 'meta_demiglace_signature':
      // Gold-rimmed plate with glossy demi-glace beef tongue & butter-gold garnish
      drawPlate(ctx, ox, oy, '#F5D882');
      ctx.fillStyle = '#4F1D15';
      ctx.fillRect(ox + 3, oy + 5, 10, 5);
      ctx.fillStyle = '#7A3222';
      ctx.fillRect(ox + 4, oy + 4, 8, 4);
      ctx.fillStyle = '#B86248';
      ctx.fillRect(ox + 5, oy + 5, 3, 1);
      ctx.fillStyle = '#F7D154';
      ctx.fillRect(ox + 10, oy + 7, 2, 2);
      ctx.fillStyle = '#4EA352';
      ctx.fillRect(ox + 8, oy + 3, 2, 2);
      break;
    default: // dirty_plate
      ctx.fillStyle = '#CFC5B8';
      ctx.fillRect(ox + 3, oy + 8, 10, 4);
      ctx.fillStyle = '#8F5934';
      ctx.fillRect(ox + 6, oy + 8, 4, 2);
      break;
  }
}

export function buildDishSpriteBank(): DishSpriteBank {
  const cell = 16;
  const pad = 2;
  const stride = cell + pad * 2;
  const cols = 6;
  const rows = Math.ceil(DISH_IDS.length / cols);
  const atlasW = cols * stride;
  const atlasH = rows * stride;

  const canvas = document.createElement('canvas');
  canvas.width = atlasW;
  canvas.height = atlasH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const uvs: Record<string, { u0: number; v0: number; du: number; dv: number }> = {};
  const dataUrls: Record<string, string> = {};

  DISH_IDS.forEach((id, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ox = col * stride + pad;
    const oy = row * stride + pad;
    drawDishIcon(ctx, id, ox, oy);
    applySelectiveOutline(ctx, ox - 1, oy - 1, cell + 2, cell + 2);

    // Individual data URL for crisp HUD / speech bubbles
    const single = document.createElement('canvas');
    single.width = cell;
    single.height = cell;
    const sCtx = single.getContext('2d')!;
    sCtx.drawImage(canvas, ox, oy, cell, cell, 0, 0, cell, cell);
    dataUrls[id] = single.toDataURL('image/png');

    // Note Three.js UV y=0 is bottom of canvas
    uvs[id] = {
      u0: (ox + 0.25) / atlasW,
      v0: 1 - (oy + cell - 0.25) / atlasH,
      du: (cell - 0.5) / atlasW,
      dv: (cell - 0.5) / atlasH,
    };
  });

  const atlas = new THREE.CanvasTexture(canvas);
  atlas.magFilter = THREE.NearestFilter;
  atlas.minFilter = THREE.NearestFilter;
  atlas.generateMipmaps = false;
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.needsUpdate = true;

  return { atlas, uvs, dataUrls };
}
