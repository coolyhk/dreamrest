import type { FurnitureType, PlacedFurniture } from './types';

export const GRID_W = 14;
export const GRID_H = 12;

export const DOOR_TILES: ReadonlyArray<{ tx: number; tz: number }> = [
  { tx: 4, tz: 11 },
  { tx: 5, tz: 11 },
];

export const DOOR_ENTRY_WORLD = { x: -2.0, z: 5.5 };
export const STREET_Z = 7.4; // tile tz ~ 12.9 (red-carpet sidewalk center)
export const STREET_MIN_X = -10.5;
export const STREET_MAX_X = 9.5;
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

export function isInsideGrid(tx: number, tz: number): boolean {
  return tx >= 0 && tx < GRID_W && tz >= 0 && tz < GRID_H;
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
  return type === 'cctv' || type === 'sprinkler' || type === 'chandelier';
}

export function isPassThroughType(type: FurnitureType): boolean {
  return type === 'cctv' || type === 'sprinkler' || type === 'chandelier';
}

export function buildBlockedGrid(
  furniture: PlacedFurniture[],
  ignoreId?: string
): boolean[][] {
  const blocked: boolean[][] = Array.from({ length: GRID_W }, () =>
    Array.from({ length: GRID_H }, () => false)
  );
  for (const item of furniture) {
    if (item.id === ignoreId || isPassThroughType(item.type)) continue;
    for (const t of getFurnitureFootprintTiles(item)) {
      if (isInsideGrid(t.tx, t.tz)) {
        blocked[t.tx][t.tz] = true;
      }
    }
  }
  return blocked;
}

export function findAdjacentWalkableTile(
  item: PlacedFurniture,
  blocked: boolean[][],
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
      if (isInsideGrid(tx, tz) && !blocked[tx][tz]) {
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

export function getSeatWorldPositions(
  item: PlacedFurniture
): Array<{ x: number; z: number; faceX: number; faceZ: number }> {
  const c = getFurnitureWorldCenter(item);
  const { w, d } = getRotatedFootprint(item.width, item.depth, item.rotation);
  const seats: Array<{ x: number; z: number; faceX: number; faceZ: number }> = [];
  if (item.type === 'table_2' || item.type === 'table_luxury') {
    if (w >= d) {
      seats.push({ x: c.x - 0.56, z: c.z, faceX: 1, faceZ: 0 });
      seats.push({ x: c.x + 0.56, z: c.z, faceX: -1, faceZ: 0 });
    } else {
      seats.push({ x: c.x, z: c.z - 0.56, faceX: 0, faceZ: 1 });
      seats.push({ x: c.x, z: c.z + 0.56, faceX: 0, faceZ: -1 });
    }
    if (item.type === 'table_luxury') {
      // 4-seat luxury round/square table
      seats.push({ x: c.x, z: c.z - 0.68, faceX: 0, faceZ: 1 });
      seats.push({ x: c.x, z: c.z + 0.68, faceX: 0, faceZ: -1 });
    }
  } else if (item.type === 'table_4') {
    seats.push({ x: c.x - 0.45, z: c.z - 0.62, faceX: 0, faceZ: 1 });
    seats.push({ x: c.x + 0.45, z: c.z - 0.62, faceX: 0, faceZ: 1 });
    seats.push({ x: c.x - 0.45, z: c.z + 0.62, faceX: 0, faceZ: -1 });
    seats.push({ x: c.x + 0.45, z: c.z + 0.62, faceX: 0, faceZ: -1 });
  } else if (item.type === 'table_6') {
    if (w >= d) {
      seats.push({ x: c.x - 0.9, z: c.z - 0.62, faceX: 0, faceZ: 1 });
      seats.push({ x: c.x, z: c.z - 0.62, faceX: 0, faceZ: 1 });
      seats.push({ x: c.x + 0.9, z: c.z - 0.62, faceX: 0, faceZ: 1 });
      seats.push({ x: c.x - 0.9, z: c.z + 0.62, faceX: 0, faceZ: -1 });
      seats.push({ x: c.x, z: c.z + 0.62, faceX: 0, faceZ: -1 });
      seats.push({ x: c.x + 0.9, z: c.z + 0.62, faceX: 0, faceZ: -1 });
    } else {
      seats.push({ x: c.x - 0.62, z: c.z - 0.9, faceX: 1, faceZ: 0 });
      seats.push({ x: c.x - 0.62, z: c.z, faceX: 1, faceZ: 0 });
      seats.push({ x: c.x - 0.62, z: c.z + 0.9, faceX: 1, faceZ: 0 });
      seats.push({ x: c.x + 0.62, z: c.z - 0.9, faceX: -1, faceZ: 0 });
      seats.push({ x: c.x + 0.62, z: c.z, faceX: -1, faceZ: 0 });
      seats.push({ x: c.x + 0.62, z: c.z + 0.9, faceX: -1, faceZ: 0 });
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
  blocked: boolean[][],
  start: { tx: number; tz: number },
  goal: { tx: number; tz: number },
  congestionMap?: Map<string, number>
): Array<{ tx: number; tz: number }> {
  const sx = Math.max(0, Math.min(GRID_W - 1, start.tx));
  const sz = Math.max(0, Math.min(GRID_H - 1, start.tz));
  const gx = Math.max(0, Math.min(GRID_W - 1, goal.tx));
  const gz = Math.max(0, Math.min(GRID_H - 1, goal.tz));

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
      if (!isInsideGrid(nx, nz)) continue;
      const nKey = key(nx, nz);
      if (closed.has(nKey)) continue;
      const isGoal = nx === gx && nz === gz;
      if (blocked[nx][nz] && !isGoal) continue;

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
  ignoreId?: string
): { valid: boolean; reason?: string } {
  const { w, d } = getRotatedFootprint(width, depth, rotation);
  if (tileX < 0 || tileZ < 0 || tileX + w > GRID_W || tileZ + d > GRID_H) {
    return { valid: false, reason: '超出餐廳邊界' };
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
  const blocked = buildBlockedGrid(furniture, ignoreId);
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < d; dz++) {
      if (blocked[tileX + dx][tileZ + dz]) {
        return { valid: false, reason: '位置已被佔用' };
      }
    }
  }
  return { valid: true };
}

export function validateLayoutReachability(furniture: PlacedFurniture[]): {
  ok: boolean;
  warning: string | null;
} {
  const blocked = buildBlockedGrid(furniture);
  const start = DOOR_TILES[0];
  if (blocked[start.tx][start.tz]) {
    return { ok: false, warning: '大門入口被傢俱擋住了！' };
  }
  const register = furniture.find((f) => f.type === 'register');
  if (!register) return { ok: false, warning: '缺少收銀台，無法結帳！' };
  const pass = furniture.find((f) => f.type === 'kitchen_pass');
  if (!pass) return { ok: false, warning: '缺少出餐口，無法送餐！' };
  const stove = furniture.find((f) => f.type === 'kitchen_stove');
  if (!stove) return { ok: false, warning: '缺少爐台，無法烹飪！' };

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
