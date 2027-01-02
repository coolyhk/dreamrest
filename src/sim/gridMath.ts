import type { FurnitureType, PlacedFurniture, PlotDef, PlotId } from './types';

// Anchor dimensions of the starter Main Wing (keeps world coords 100% consistent)
export const GRID_W = 14;
export const GRID_H = 12;

// Full expandable campus bounds (20 x 18 = 360 tiles max)
export const WORLD_MIN_TX = 0;
export const WORLD_MAX_TX = 20; // exclusive
export const WORLD_MIN_TZ = -6;
export const WORLD_MAX_TZ = 12; // exclusive

export const DEFAULT_UNLOCKED_PLOTS: ReadonlyArray<PlotId> = ['main'];

export const PLOT_CATALOG: ReadonlyArray<PlotDef> = [
  {
    id: 'main',
    name: '主營業廳',
    subtitle: '14×12 起始店面（168 格）',
    description: '洋食屋的起點，包含經典紅毯大門、內外場核心區域。',
    x0: 0,
    x1: 14,
    z0: 0,
    z1: 12,
    cost: 0,
  },
  {
    id: 'east_wing',
    name: '東側陽光包廂廳',
    subtitle: '+6×12 擴建區（+72 格）',
    description: '向東打通寬敞採光長廳，非常適合增設大量餐桌、包廂桌與法式紅酒咖啡吧！',
    x0: 14,
    x1: 20,
    z0: 0,
    z1: 12,
    cost: 42000,
    requiresAny: ['main'],
  },
  {
    id: 'north_wing',
    name: '北側中央大廚房',
    subtitle: '+14×6 擴建區（+84 格）',
    description: '參考 Two Point 雙點式園區擴建！向北開拓大型專業廚房與後廳，輕鬆配置焗爐、雪櫃、備料台與洗碗機。',
    x0: 0,
    x1: 14,
    z0: -6,
    z1: 0,
    cost: 52000,
    requiresAny: ['main'],
  },
  {
    id: 'northeast_wing',
    name: '東北尊爵花園廳',
    subtitle: '+6×6 擴建區（+36 格）',
    description: '打通東北最後一塊黃金地段，組成 20×18（360 格）超大型旗艦級夢幻西餐廳！',
    x0: 14,
    x1: 20,
    z0: -6,
    z1: 0,
    cost: 68000,
    requiresAny: ['east_wing', 'north_wing'],
  },
];

export const PLOT_BY_ID: Record<PlotId, PlotDef> = Object.fromEntries(
  PLOT_CATALOG.map((p) => [p.id, p])
) as Record<PlotId, PlotDef>;

export const DOOR_TILES: ReadonlyArray<{ tx: number; tz: number }> = [
  { tx: 4, tz: 11 },
  { tx: 5, tz: 11 },
];

export const DOOR_ENTRY_WORLD = { x: -2.0, z: 5.5 };
export const STREET_Z = 7.4; // tile tz ~ 12.9 (red-carpet sidewalk center)
export const STREET_MIN_X = -10.5;
export const STREET_MAX_X = 14.5;
export const QUEUE_TILES: ReadonlyArray<{ tx: number; tz: number }> = [
  { tx: 4, tz: 10 },
  { tx: 3, tz: 10 },
  { tx: 3, tz: 11 },
  { tx: 2, tz: 11 },
  { tx: 2, tz: 10 },
];

export function tileToWorld(tx: number, tz: number): { x: number; z: number } {
  return {
    x: tx - GRID_W / 2 + 0.5,
    z: tz - GRID_H / 2 + 0.5,
  };
}

export function worldToTile(wx: number, wz: number): { tx: number; tz: number } {
  return {
    tx: Math.floor(wx + GRID_W / 2),
    tz: Math.floor(wz + GRID_H / 2),
  };
}

export function isTileInPlot(tx: number, tz: number, plot: PlotDef): boolean {
  return tx >= plot.x0 && tx < plot.x1 && tz >= plot.z0 && tz < plot.z1;
}

export function isTileOwned(
  tx: number,
  tz: number,
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): boolean {
  for (const pid of unlockedPlots) {
    const plot = PLOT_BY_ID[pid];
    if (plot && isTileInPlot(tx, tz, plot)) return true;
  }
  return false;
}

export function findPlotAtTile(tx: number, tz: number): PlotDef | undefined {
  return PLOT_CATALOG.find((p) => isTileInPlot(tx, tz, p));
}

export function canUnlockPlot(
  plotId: PlotId,
  unlockedPlots: ReadonlyArray<PlotId>
): { ok: boolean; reason?: string } {
  if (unlockedPlots.includes(plotId)) return { ok: false, reason: '已擁有此地塊' };
  const def = PLOT_BY_ID[plotId];
  if (!def) return { ok: false, reason: '未知地塊' };
  if (def.requiresAny && def.requiresAny.length > 0) {
    const hasAdj = def.requiresAny.some((req) => unlockedPlots.includes(req));
    if (!hasAdj) {
      const names = def.requiresAny.map((r) => PLOT_BY_ID[r]?.name ?? r).join('或');
      return { ok: false, reason: `需先擴建「${names}」` };
    }
  }
  return { ok: true };
}

export function getOwnedWorldBounds(unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS): {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  totalTiles: number;
} {
  let minTx = 0;
  let maxTx = GRID_W;
  let minTz = 0;
  let maxTz = GRID_H;
  let totalTiles = 0;
  for (const pid of unlockedPlots) {
    const p = PLOT_BY_ID[pid];
    if (!p) continue;
    minTx = Math.min(minTx, p.x0);
    maxTx = Math.max(maxTx, p.x1);
    minTz = Math.min(minTz, p.z0);
    maxTz = Math.max(maxTz, p.z1);
    totalTiles += (p.x1 - p.x0) * (p.z1 - p.z0);
  }
  const minX = minTx - GRID_W / 2;
  const maxX = maxTx - GRID_W / 2;
  const minZ = minTz - GRID_H / 2;
  const maxZ = maxTz - GRID_H / 2;
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    centerX: (minX + maxX) * 0.5,
    centerZ: (minZ + maxZ) * 0.5,
    totalTiles,
  };
}

export function isInsideGrid(
  tx: number,
  tz: number,
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): boolean {
  return isTileOwned(tx, tz, unlockedPlots);
}

export function getRotatedFootprint(
  width: number,
  depth: number,
  rotation: 0 | 1 | 2 | 3
): { w: number; d: number } {
  if (rotation === 1 || rotation === 3) {
    return { w: depth, d: width };
  }
  return { w: width, d: depth };
}

export function getFurnitureFootprintTiles(
  item: Pick<PlacedFurniture, 'tileX' | 'tileZ' | 'width' | 'depth' | 'rotation'>
): Array<{ tx: number; tz: number }> {
  const { w, d } = getRotatedFootprint(item.width, item.depth, item.rotation);
  const tiles: Array<{ tx: number; tz: number }> = [];
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < d; dz++) {
      tiles.push({ tx: item.tileX + dx, tz: item.tileZ + dz });
    }
  }
  return tiles;
}

export function getFurnitureWorldCenter(
  item: Pick<PlacedFurniture, 'tileX' | 'tileZ' | 'width' | 'depth' | 'rotation'>
): { x: number; z: number } {
  const { w, d } = getRotatedFootprint(item.width, item.depth, item.rotation);
  return {
    x: item.tileX + w / 2 - GRID_W / 2,
    z: item.tileZ + d / 2 - GRID_H / 2,
  };
}

export function isWallMountedType(type: FurnitureType): boolean {
  return type === 'cctv' || type === 'sprinkler' || type === 'chandelier' || type === 'decor_imperial_chandelier';
}

export function isPassThroughType(type: FurnitureType): boolean {
  return type === 'cctv' || type === 'sprinkler' || type === 'chandelier' || type === 'decor_imperial_chandelier';
}

export interface BlockedGrid {
  readonly blockedSet: Set<string>;
  readonly unlockedPlots: ReadonlyArray<PlotId>;
  isBlocked(tx: number, tz: number): boolean;
  isWalkable(tx: number, tz: number): boolean;
}

export function buildBlockedGrid(
  furniture: PlacedFurniture[],
  ignoreId?: string,
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): BlockedGrid {
  const blockedSet = new Set<string>();
  for (const item of furniture) {
    if (item.id === ignoreId || isPassThroughType(item.type)) continue;
    for (const t of getFurnitureFootprintTiles(item)) {
      if (isTileOwned(t.tx, t.tz, unlockedPlots)) {
        blockedSet.add(`${t.tx},${t.tz}`);
      }
    }
  }
  const plotsCopy = [...unlockedPlots];
  return {
    blockedSet,
    unlockedPlots: plotsCopy,
    isBlocked(tx: number, tz: number) {
      return !isTileOwned(tx, tz, plotsCopy) || blockedSet.has(`${tx},${tz}`);
    },
    isWalkable(tx: number, tz: number) {
      return isTileOwned(tx, tz, plotsCopy) && !blockedSet.has(`${tx},${tz}`);
    },
  };
}

export function findAdjacentWalkableTile(
  item: PlacedFurniture,
  blocked: BlockedGrid,
  preferFrom?: { tx: number; tz: number }
): { tx: number; tz: number } | null {
  const { w, d } = getRotatedFootprint(item.width, item.depth, item.rotation);
  const candidates: Array<{ tx: number; tz: number }> = [];
  for (let dx = -1; dx <= w; dx++) {
    for (let dz = -1; dz <= d; dz++) {
      const onEdge =
        (dx === -1 || dx === w) !== (dz === -1 || dz === d) &&
        dx >= -1 &&
        dx <= w &&
        dz >= -1 &&
        dz <= d &&
        !(dx === -1 && dz === -1) &&
        !(dx === w && dz === -1) &&
        !(dx === -1 && dz === d) &&
        !(dx === w && dz === d);
      if (!onEdge) continue;
      const tx = item.tileX + dx;
      const tz = item.tileZ + dz;
      if (blocked.isWalkable(tx, tz)) {
        candidates.push({ tx, tz });
      }
    }
  }
  if (candidates.length === 0) return null;
  if (!preferFrom) return candidates[0];
  candidates.sort(
    (a, b) =>
      Math.abs(a.tx - preferFrom.tx) +
      Math.abs(a.tz - preferFrom.tz) -
      (Math.abs(b.tx - preferFrom.tx) + Math.abs(b.tz - preferFrom.tz))
  );
  return candidates[0];
}

/**
 * Find a walkable tile strictly on the front (+Z local) or back (-Z local) side
 * of a rotated furniture piece (e.g., guest in front of cashier, waiter behind cashier).
 * Gracefully falls back to any adjacent walkable tile if the preferred side is blocked.
 */
export function findFurnitureSideTile(
  item: PlacedFurniture,
  side: 'front' | 'back',
  blocked: BlockedGrid,
  preferFrom?: { tx: number; tz: number }
): { tx: number; tz: number } | null {
  const { w, d } = getRotatedFootprint(item.width, item.depth, item.rotation);
  // local +Z rotates to: 0 -> +Z (south), 1 -> +X (east), 2 -> -Z (north), 3 -> -X (west)
  const effectiveDir = (item.rotation + (side === 'back' ? 2 : 0)) % 4;
  const sideCandidates: Array<{ tx: number; tz: number }> = [];

  if (effectiveDir === 0) {
    // South edge (dz = d)
    for (let dx = 0; dx < w; dx++) {
      const tx = item.tileX + dx;
      const tz = item.tileZ + d;
      if (blocked.isWalkable(tx, tz)) sideCandidates.push({ tx, tz });
    }
  } else if (effectiveDir === 1) {
    // East edge (dx = w)
    for (let dz = 0; dz < d; dz++) {
      const tx = item.tileX + w;
      const tz = item.tileZ + dz;
      if (blocked.isWalkable(tx, tz)) sideCandidates.push({ tx, tz });
    }
  } else if (effectiveDir === 2) {
    // North edge (dz = -1)
    for (let dx = 0; dx < w; dx++) {
      const tx = item.tileX + dx;
      const tz = item.tileZ - 1;
      if (blocked.isWalkable(tx, tz)) sideCandidates.push({ tx, tz });
    }
  } else {
    // West edge (dx = -1)
    for (let dz = 0; dz < d; dz++) {
      const tx = item.tileX - 1;
      const tz = item.tileZ + dz;
      if (blocked.isWalkable(tx, tz)) sideCandidates.push({ tx, tz });
    }
  }

  if (sideCandidates.length > 0) {
    if (preferFrom) {
      sideCandidates.sort(
        (a, b) =>
          Math.abs(a.tx - preferFrom.tx) +
          Math.abs(a.tz - preferFrom.tz) -
          (Math.abs(b.tx - preferFrom.tx) + Math.abs(b.tz - preferFrom.tz))
      );
    }
    return sideCandidates[0];
  }
  return findAdjacentWalkableTile(item, blocked, preferFrom);
}

export type SeatStyle = 'chair' | 'stool' | 'tatami' | 'booth';

export interface SeatAnchor {
  x: number;
  z: number;
  chairX: number;
  chairZ: number;
  faceX: number;
  faceZ: number;
  seatY: number;
  dishY: number;
  outwardOffset: number;
  seatStyle: SeatStyle;
}

export function getSeatWorldPositions(item: PlacedFurniture): SeatAnchor[] {
  const c = getFurnitureWorldCenter(item);
  const { w, d } = getRotatedFootprint(item.width, item.depth, item.rotation);
  const seats: SeatAnchor[] = [];

  if (item.type === 'table_2' || item.type === 'table_marble_2' || item.type === 'marble_bistro_2') {
    const chairOff = 0.68;
    const seatOff = 0.64;
    const seatY = 0.14;
    const dishY = 0.84;
    if (item.rotation % 2 === 0) {
      seats.push({
        x: c.x - seatOff,
        z: c.z,
        chairX: c.x - chairOff,
        chairZ: c.z,
        faceX: 1,
        faceZ: 0,
        seatY,
        dishY,
        outwardOffset: seatOff,
        seatStyle: 'chair',
      });
      seats.push({
        x: c.x + seatOff,
        z: c.z,
        chairX: c.x + chairOff,
        chairZ: c.z,
        faceX: -1,
        faceZ: 0,
        seatY,
        dishY,
        outwardOffset: seatOff,
        seatStyle: 'chair',
      });
    } else {
      seats.push({
        x: c.x,
        z: c.z - seatOff,
        chairX: c.x,
        chairZ: c.z - chairOff,
        faceX: 0,
        faceZ: 1,
        seatY,
        dishY,
        outwardOffset: seatOff,
        seatStyle: 'chair',
      });
      seats.push({
        x: c.x,
        z: c.z + seatOff,
        chairX: c.x,
        chairZ: c.z + chairOff,
        faceX: 0,
        faceZ: -1,
        seatY,
        dishY,
        outwardOffset: seatOff,
        seatStyle: 'chair',
      });
    }
  } else if (item.type === 'table_4' || item.type === 'table_luxury') {
    const chairOff = 0.68;
    const seatOff = 0.64;
    const along = 0.48;
    const seatY = 0.14;
    const dishY = 0.84;
    if (w >= d) {
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z - seatOff,
          chairX: c.x + lx,
          chairZ: c.z - chairOff,
          faceX: 0,
          faceZ: 1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z + seatOff,
          chairX: c.x + lx,
          chairZ: c.z + chairOff,
          faceX: 0,
          faceZ: -1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
    } else {
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x - seatOff,
          z: c.z + lz,
          chairX: c.x - chairOff,
          chairZ: c.z + lz,
          faceX: 1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x + seatOff,
          z: c.z + lz,
          chairX: c.x + chairOff,
          chairZ: c.z + lz,
          faceX: -1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
    }
  } else if (item.type === 'table_booth_4' || item.type === 'booth_sofa_4') {
    const chairOff = 0.56;
    const seatOff = 0.55;
    const along = 0.46;
    const seatY = 0.14;
    const dishY = 0.78;
    if (w >= d) {
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z - seatOff,
          chairX: c.x + lx,
          chairZ: c.z - chairOff,
          faceX: 0,
          faceZ: 1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'booth',
        });
      }
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z + seatOff,
          chairX: c.x + lx,
          chairZ: c.z + chairOff,
          faceX: 0,
          faceZ: -1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'booth',
        });
      }
    } else {
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x - seatOff,
          z: c.z + lz,
          chairX: c.x - chairOff,
          chairZ: c.z + lz,
          faceX: 1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'booth',
        });
      }
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x + seatOff,
          z: c.z + lz,
          chairX: c.x + chairOff,
          chairZ: c.z + lz,
          faceX: -1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'booth',
        });
      }
    }
  } else if (item.type === 'table_teppan_4') {
    const chairOff = 0.74;
    const seatOff = 0.72;
    const along = 0.48;
    const seatY = 0.24;
    const dishY = 0.98;
    if (w >= d) {
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z - seatOff,
          chairX: c.x + lx,
          chairZ: c.z - chairOff,
          faceX: 0,
          faceZ: 1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z + seatOff,
          chairX: c.x + lx,
          chairZ: c.z + chairOff,
          faceX: 0,
          faceZ: -1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
    } else {
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x - seatOff,
          z: c.z + lz,
          chairX: c.x - chairOff,
          chairZ: c.z + lz,
          faceX: 1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x + seatOff,
          z: c.z + lz,
          chairX: c.x + chairOff,
          chairZ: c.z + lz,
          faceX: -1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
    }
  } else if (item.type === 'hinoki_sushi_counter') {
    const chairOff = 0.72;
    const seatOff = 0.7;
    const seatY = 0.24;
    const dishY = 0.96;
    const alongOffsets = [-0.96, -0.32, 0.32, 0.96];
    // Guests sit along the front (+Z local) of the 3x1 hinoki sushi bar facing the counter
    if (item.rotation === 0) {
      for (const lx of alongOffsets) {
        seats.push({
          x: c.x + lx,
          z: c.z + seatOff,
          chairX: c.x + lx,
          chairZ: c.z + chairOff,
          faceX: 0,
          faceZ: -1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
    } else if (item.rotation === 1) {
      for (const lz of alongOffsets) {
        seats.push({
          x: c.x + seatOff,
          z: c.z + lz,
          chairX: c.x + chairOff,
          chairZ: c.z + lz,
          faceX: -1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
    } else if (item.rotation === 2) {
      for (const lx of alongOffsets) {
        seats.push({
          x: c.x + lx,
          z: c.z - seatOff,
          chairX: c.x + lx,
          chairZ: c.z - chairOff,
          faceX: 0,
          faceZ: 1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
    } else {
      for (const lz of alongOffsets) {
        seats.push({
          x: c.x - seatOff,
          z: c.z + lz,
          chairX: c.x - chairOff,
          chairZ: c.z + lz,
          faceX: 1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'stool',
        });
      }
    }
  } else if (item.type === 'table_tatami_4' || item.type === 'shoji_private_booth') {
    const cushionOff = 0.72;
    const along = 0.4;
    const seatY = 0.04;
    const dishY = 0.58;
    if (item.rotation % 2 === 0) {
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z - cushionOff,
          chairX: c.x + lx,
          chairZ: c.z - cushionOff,
          faceX: 0,
          faceZ: 1,
          seatY,
          dishY,
          outwardOffset: cushionOff,
          seatStyle: 'tatami',
        });
      }
      for (const lx of [-along, along]) {
        seats.push({
          x: c.x + lx,
          z: c.z + cushionOff,
          chairX: c.x + lx,
          chairZ: c.z + cushionOff,
          faceX: 0,
          faceZ: -1,
          seatY,
          dishY,
          outwardOffset: cushionOff,
          seatStyle: 'tatami',
        });
      }
    } else {
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x - cushionOff,
          z: c.z + lz,
          chairX: c.x - cushionOff,
          chairZ: c.z + lz,
          faceX: 1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: cushionOff,
          seatStyle: 'tatami',
        });
      }
      for (const lz of [-along, along]) {
        seats.push({
          x: c.x + cushionOff,
          z: c.z + lz,
          chairX: c.x + cushionOff,
          chairZ: c.z + lz,
          faceX: -1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: cushionOff,
          seatStyle: 'tatami',
        });
      }
    }
  } else if (item.type === 'table_6' || item.type === 'table_royal_6') {
    const chairOff = 0.68;
    const seatOff = 0.64;
    const seatY = 0.14;
    const dishY = item.type === 'table_royal_6' ? 0.85 : 0.84;
    if (w >= d) {
      for (const lx of [-0.9, 0, 0.9]) {
        seats.push({
          x: c.x + lx,
          z: c.z - seatOff,
          chairX: c.x + lx,
          chairZ: c.z - chairOff,
          faceX: 0,
          faceZ: 1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
      for (const lx of [-0.9, 0, 0.9]) {
        seats.push({
          x: c.x + lx,
          z: c.z + seatOff,
          chairX: c.x + lx,
          chairZ: c.z + chairOff,
          faceX: 0,
          faceZ: -1,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
    } else {
      for (const lz of [-0.9, 0, 0.9]) {
        seats.push({
          x: c.x - seatOff,
          z: c.z + lz,
          chairX: c.x - chairOff,
          chairZ: c.z + lz,
          faceX: 1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
      for (const lz of [-0.9, 0, 0.9]) {
        seats.push({
          x: c.x + seatOff,
          z: c.z + lz,
          chairX: c.x + chairOff,
          chairZ: c.z + lz,
          faceX: -1,
          faceZ: 0,
          seatY,
          dishY,
          outwardOffset: seatOff,
          seatStyle: 'chair',
        });
      }
    }
  }
  return seats;
}

const DIRS: ReadonlyArray<{ dx: number; dz: number }> = [
  { dx: 1, dz: 0 },
  { dx: -1, dz: 0 },
  { dx: 0, dz: 1 },
  { dx: 0, dz: -1 },
];

export function findPath(
  blocked: BlockedGrid,
  start: { tx: number; tz: number },
  goal: { tx: number; tz: number },
  congestionMap?: Map<string, number>
): Array<{ tx: number; tz: number }> {
  const sx = isTileOwned(start.tx, start.tz, blocked.unlockedPlots) ? start.tx : DOOR_TILES[0].tx;
  const sz = isTileOwned(start.tx, start.tz, blocked.unlockedPlots) ? start.tz : DOOR_TILES[0].tz;
  const gx = goal.tx;
  const gz = goal.tz;

  if (!isTileOwned(gx, gz, blocked.unlockedPlots)) return [];
  if (sx === gx && sz === gz) return [{ tx: gx, tz: gz }];

  const key = (x: number, z: number) => `${x},${z}`;
  const open: Array<{ tx: number; tz: number; g: number; f: number }> = [
    { tx: sx, tz: sz, g: 0, f: Math.abs(gx - sx) + Math.abs(gz - sz) },
  ];
  const gScore = new Map<string, number>([[key(sx, sz), 0]]);
  const cameFrom = new Map<string, { tx: number; tz: number }>();
  const closed = new Set<string>();

  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0];
    const cKey = key(curr.tx, curr.tz);
    if (curr.tx === gx && curr.tz === gz) {
      const path: Array<{ tx: number; tz: number }> = [];
      let p: { tx: number; tz: number } | undefined = { tx: gx, tz: gz };
      while (p && !(p.tx === sx && p.tz === sz)) {
        path.push(p);
        p = cameFrom.get(key(p.tx, p.tz));
      }
      path.reverse();
      return path;
    }
    closed.add(cKey);

    for (const dir of DIRS) {
      const nx = curr.tx + dir.dx;
      const nz = curr.tz + dir.dz;
      if (!isTileOwned(nx, nz, blocked.unlockedPlots)) continue;
      const nKey = key(nx, nz);
      if (closed.has(nKey)) continue;
      const isGoal = nx === gx && nz === gz;
      if (blocked.blockedSet.has(nKey) && !isGoal) continue;

      const crowdPenalty = congestionMap?.get(nKey) ? 2.5 : 0;
      const tentativeG = curr.g + 1 + crowdPenalty;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nKey, { tx: curr.tx, tz: curr.tz });
        gScore.set(nKey, tentativeG);
        const h = Math.abs(gx - nx) + Math.abs(gz - nz);
        const existing = open.find((o) => o.tx === nx && o.tz === nz);
        if (existing) {
          existing.g = tentativeG;
          existing.f = tentativeG + h;
        } else {
          open.push({ tx: nx, tz: nz, g: tentativeG, f: tentativeG + h });
        }
      }
    }
  }
  return [];
}

export function canPlaceFurniture(
  furniture: PlacedFurniture[],
  type: FurnitureType,
  width: number,
  depth: number,
  tileX: number,
  tileZ: number,
  rotation: 0 | 1 | 2 | 3,
  ignoreId?: string,
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): { valid: boolean; reason?: string } {
  const { w, d } = getRotatedFootprint(width, depth, rotation);
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < d; dz++) {
      const tx = tileX + dx;
      const tz = tileZ + dz;
      if (!isTileOwned(tx, tz, unlockedPlots)) {
        const plot = findPlotAtTile(tx, tz);
        return {
          valid: false,
          reason: plot ? `需先擴建「${plot.name}」` : '超出餐廳邊界',
        };
      }
    }
  }
  if (isPassThroughType(type)) {
    return { valid: true };
  }
  // Keep entrance clear
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < d; dz++) {
      const tx = tileX + dx;
      const tz = tileZ + dz;
      if (DOOR_TILES.some((dt) => dt.tx === tx && dt.tz === tz)) {
        return { valid: false, reason: '不可擋住大門入口' };
      }
    }
  }
  const blocked = buildBlockedGrid(furniture, ignoreId, unlockedPlots);
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < d; dz++) {
      if (blocked.isBlocked(tileX + dx, tileZ + dz)) {
        return { valid: false, reason: '位置已被佔用' };
      }
    }
  }
  return { valid: true };
}

export function validateLayoutReachability(
  furniture: PlacedFurniture[],
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): {
  ok: boolean;
  warning: string | null;
} {
  const blocked = buildBlockedGrid(furniture, undefined, unlockedPlots);
  const start = DOOR_TILES[0];
  if (blocked.isBlocked(start.tx, start.tz)) {
    return { ok: false, warning: '大門入口被傢俱擋住了！' };
  }
  const register = furniture.find((f) => f.type === 'register');
  if (!register) return { ok: false, warning: '缺少收銀台，無法結帳！' };
  const pass = furniture.find((f) => f.type === 'kitchen_pass');
  if (!pass) return { ok: false, warning: '缺少出餐口，無法送餐！' };
  const stove = furniture.find(
    (f) => f.type === 'kitchen_stove' || f.type === 'kitchen_oven' || f.type === 'brick_pizza_oven'
  );
  if (!stove) return { ok: false, warning: '缺少爐台或焗爐，無法烹飪！' };

  const regTile = findAdjacentWalkableTile(register, blocked, start);
  if (!regTile || findPath(blocked, start, regTile).length === 0) {
    return { ok: false, warning: '客人無法抵達收銀台，請調整動線！' };
  }
  const passTile = findAdjacentWalkableTile(pass, blocked, start);
  if (!passTile || findPath(blocked, start, passTile).length === 0) {
    return { ok: false, warning: '外場服務生無法抵達出餐口！' };
  }
  const tables = furniture.filter((f) => f.seats > 0);
  if (tables.length === 0) {
    return { ok: false, warning: '請至少擺放一張餐桌！' };
  }
  for (const table of tables) {
    const tTile = findAdjacentWalkableTile(table, blocked, start);
    if (!tTile || findPath(blocked, start, tTile).length === 0) {
      return { ok: false, warning: '部分餐桌動線受阻，客人無法入座！' };
    }
  }
  return { ok: true, warning: null };
}

export function getFootprintTileBounds(
  f: Pick<PlacedFurniture, 'tileX' | 'tileZ' | 'width' | 'depth' | 'rotation'>
): { x0: number; z0: number; x1: number; z1: number } {
  const { w, d } = getRotatedFootprint(f.width, f.depth, f.rotation);
  return {
    x0: f.tileX,
    z0: f.tileZ,
    x1: f.tileX + w - 1,
    z1: f.tileZ + d - 1,
  };
}

export function footprintManhattanDist(
  a: Pick<PlacedFurniture, 'tileX' | 'tileZ' | 'width' | 'depth' | 'rotation'>,
  b: Pick<PlacedFurniture, 'tileX' | 'tileZ' | 'width' | 'depth' | 'rotation'>
): number {
  const ba = getFootprintTileBounds(a);
  const bb = getFootprintTileBounds(b);
  const dx = ba.x1 < bb.x0 ? bb.x0 - ba.x1 : bb.x1 < ba.x0 ? ba.x0 - bb.x1 : 0;
  const dz = ba.z1 < bb.z0 ? bb.z0 - ba.z1 : bb.z1 < ba.z0 ? ba.z0 - bb.z1 : 0;
  return dx + dz;
}

export function footprintDistToDoor(
  f: Pick<PlacedFurniture, 'tileX' | 'tileZ' | 'width' | 'depth' | 'rotation'>
): number {
  const b = getFootprintTileBounds(f);
  let minD = Infinity;
  for (const dt of DOOR_TILES) {
    const dx = b.x1 < dt.tx ? dt.tx - b.x1 : dt.tx < b.x0 ? b.x0 - dt.tx : 0;
    const dz = b.z1 < dt.tz ? dt.tz - b.z1 : dt.tz < b.z0 ? b.z0 - dt.tz : 0;
    const dist = dx + dz;
    if (dist < minD) minD = dist;
  }
  return minD;
}

export function isAdjacentToWindowWall(
  f: Pick<PlacedFurniture, 'tileX' | 'tileZ' | 'width' | 'depth' | 'rotation'>,
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): boolean {
  const b = getFootprintTileBounds(f);
  for (let tx = b.x0; tx <= b.x1; tx++) {
    for (let tz = b.z0; tz <= b.z1; tz++) {
      if (DOOR_TILES.some((dt) => dt.tx === tx && dt.tz === tz)) continue;
      if (
        !isTileOwned(tx - 1, tz, unlockedPlots) ||
        !isTileOwned(tx + 1, tz, unlockedPlots) ||
        !isTileOwned(tx, tz - 1, unlockedPlots) ||
        !isTileOwned(tx, tz + 1, unlockedPlots)
      ) {
        return true;
      }
    }
  }
  return false;
}
