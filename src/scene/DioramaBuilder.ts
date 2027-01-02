import * as THREE from 'three';
import {
  createAwningStripe,
  createBistroMarqueeSign,
  createFloorChecker,
  createFloorParquet,
  createFloorTatamiHinoki,
  createFloorTerrazzo,
  createFramedPainting,
  createKitchenSubwayTile,
  createLeadedWindow,
  createRedCarpet,
  createStreetCobble,
  createWallTexture,
} from '../art/textures/pbrGenerator';
import {
  DEFAULT_UNLOCKED_PLOTS,
  GRID_H,
  GRID_W,
  PLOT_CATALOG,
  canUnlockPlot,
  isTileOwned,
} from '../sim/gridMath';
import type { FloorStyle, PlotDef, PlotId, ScenarioId, SurfaceTheme, WallStyle } from '../sim/types';

export interface WallSegment {
  group: THREE.Group;
  outwardNormal: THREE.Vector2; // XZ outward normal
  currentScale: number;
  isEntrance?: boolean;
  fadeMeshes: THREE.Mesh[];
}

function createSunShaftTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(64, 128);
  for (let y = 0; y < 128; y++) {
    // v=1 at top (y=0, near window glass), feathering smoothly to 0 at bottom (y=127, floor)
    const v = 1 - y / 127;
    const vertFade = Math.pow(v, 1.35) * Math.min(1, (1 - v) * 8.0 + 0.35);
    for (let x = 0; x < 64; x++) {
      const u = x / 63;
      const edgeDist = Math.abs(u - 0.5) * 2.0; // 0 center -> 1 edge
      const horizFade = Math.max(0, 1 - edgeDist * edgeDist);
      const streak = 0.88 + 0.12 * Math.sin(u * Math.PI * 5.0);
      const alpha = Math.max(0, Math.min(1, vertFade * horizFade * streak));
      const idx = (y * 64 + x) * 4;
      img.data[idx] = 255;
      img.data[idx + 1] = 236;
      img.data[idx + 2] = 192;
      img.data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSouthRoadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // Dark slate asphalt base
  ctx.fillStyle = '#252933';
  ctx.fillRect(0, 0, 512, 128);
  // Subtle aggregate speckles
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 650; i++) {
    const px = (i * 73) % 512;
    const py = (i * 41) % 128;
    ctx.fillRect(px, py, 2, 2);
  }
  // Curb gutter shadow along north edge (top)
  const g = ctx.createLinearGradient(0, 0, 0, 18);
  g.addColorStop(0, 'rgba(10,12,18,0.65)');
  g.addColorStop(1, 'rgba(10,12,18,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 18);
  // Subtle worn dashed center line
  ctx.fillStyle = 'rgba(224, 198, 138, 0.36)';
  for (let x = 12; x < 512; x += 44) {
    if (x > 190 && x < 268) continue;
    ctx.fillRect(x, 62, 22, 4);
  }
  // Crosswalk stripes aligned opposite the bistro entrance (world x ~ -2.0 on road center x=3.0, width=56 -> u ~ 0.41)
  ctx.fillStyle = 'rgba(228, 226, 218, 0.42)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(198, 14 + i * 18, 42, 10);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPerimeterFacadeTexture(scenarioId: ScenarioId): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  wallTint: string;
  roofColor: string;
  treeColor: string;
} {
  const isJp = scenarioId === 'tokyo' || scenarioId === 'kyoto_jp';
  const isParis = scenarioId === 'paris';
  const isHk = scenarioId === 'hongkong';

  const baseBg = isJp ? '#3E332B' : isParis ? '#6E6659' : isHk ? '#2B313E' : '#402B27';
  const trimCol = isJp ? '#251C16' : isParis ? '#4C4A52' : isHk ? '#3B4254' : '#261D1C';
  const roofColor = isJp ? '#282320' : isParis ? '#39404F' : isHk ? '#2E3442' : '#2A2322';
  const treeColor = isJp ? '#C989A3' : '#356640';

  const mapC = document.createElement('canvas');
  mapC.width = 512;
  mapC.height = 256;
  const ctx = mapC.getContext('2d')!;
  const emC = document.createElement('canvas');
  emC.width = 512;
  emC.height = 256;
  const ectx = emC.getContext('2d')!;

  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, 512, 256);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 256);

  // Subtle architectural band lines
  ctx.fillStyle = trimCol;
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 512, isParis ? 5 : 4);
  }
  if (isJp) {
    // Timber ground-floor wainscoting & vertical slats
    ctx.fillStyle = '#2B2018';
    ctx.fillRect(0, 178, 512, 78);
    ctx.fillStyle = 'rgba(20,14,10,0.45)';
    for (let x = 0; x < 512; x += 14) ctx.fillRect(x, 178, 3, 78);
  }

  // Multi-row glowing warm windows across the building silhouette
  const cols = isHk ? 10 : 8;
  const rows = isHk ? 4 : 3;
  const cellW = 512 / cols;
  const cellH = 180 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const litSeed = ((r * 17 + c * 31 + scenarioId.length * 7) % 10);
      const lit = litSeed < 7;
      const wx = Math.round(c * cellW + cellW * 0.24);
      const wy = Math.round(18 + r * cellH + cellH * 0.16);
      const ww = Math.round(cellW * (isParis ? 0.44 : 0.52));
      const wh = Math.round(cellH * (isParis ? 0.64 : 0.56));

      ctx.fillStyle = trimCol;
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const winCol = lit
        ? litSeed % 3 === 0
          ? '#FFD99E'
          : '#FFB969'
        : '#1E2430';
      ctx.fillStyle = winCol;
      ctx.fillRect(wx, wy, ww, wh);
      if (lit) {
        ectx.fillStyle = litSeed % 3 === 0 ? '#E8B872' : '#D98C45';
        ectx.fillRect(wx, wy, ww, wh);
      }
      // Window mullions (shoji / French pane / sash)
      ctx.fillStyle = trimCol;
      ctx.fillRect(wx + Math.floor(ww / 2) - 1, wy, 2, wh);
      ectx.fillStyle = '#000000';
      ectx.fillRect(wx + Math.floor(ww / 2) - 1, wy, 2, wh);
      if (isJp || isParis) {
        ctx.fillRect(wx, wy + Math.floor(wh / 2) - 1, ww, 2);
        ectx.fillRect(wx, wy + Math.floor(wh / 2) - 1, ww, 2);
      }
      // New York wrought-iron fire escape rails on alternating cols
      if (!isJp && !isParis && !isHk && c % 3 === 1) {
        ctx.fillStyle = '#14151A';
        ctx.fillRect(wx - 6, wy + wh + 2, ww + 12, 3);
        ctx.fillRect(wx - 4, wy + wh - 8, ww + 8, 2);
      }
      // Paris balcony rails
      if (isParis) {
        ctx.fillStyle = '#20222B';
        ctx.fillRect(wx - 4, wy + wh - 8, ww + 8, 3);
      }
    }
  }

  // Ground-floor shopfront accents
  if (isJp) {
    // Warm lanterns under dark eaves
    for (let x = 36; x < 512; x += 96) {
      ctx.fillStyle = '#D95338';
      ctx.fillRect(x, 200, 14, 22);
      ectx.fillStyle = '#FF7B47';
      ectx.fillRect(x + 1, 202, 12, 18);
    }
  } else if (isHk) {
    // Subtle vertical warm amber/teal neon fascia signs
    const signs: Array<[number, number, string, string]> = [
      [82, 48, '#FFC46B', '#FFAA40'],
      [256, 36, '#7BE0E8', '#3BBBD0'],
      [412, 62, '#FF9B7A', '#E86E4A'],
    ];
    for (const [sx, sy, cCol, eCol] of signs) {
      ctx.fillStyle = cCol;
      ctx.fillRect(sx, sy, 14, 92);
      ectx.fillStyle = eCol;
      ectx.fillRect(sx + 1, sy + 2, 12, 88);
    }
  } else {
    // Subtle lit shopfront awning glow along base
    for (let x = 28; x < 512; x += 128) {
      ctx.fillStyle = '#C9985A';
      ctx.fillRect(x, 208, 72, 28);
      ectx.fillStyle = '#A87438';
      ectx.fillRect(x + 2, 212, 68, 22);
    }
  }

  const map = new THREE.CanvasTexture(mapC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emC);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap, wallTint: '#FFFFFF', roofColor, treeColor };
}

function createPlotPlaqueTexture(plot: PlotDef, canBuyNow: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Dark walnut blueprint plaque with double brass border
  ctx.fillStyle = canBuyNow ? 'rgba(28, 20, 14, 0.92)' : 'rgba(28, 30, 40, 0.88)';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = canBuyNow ? '#E6BC6E' : '#7D8296';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.strokeStyle = canBuyNow ? 'rgba(245, 221, 164, 0.45)' : 'rgba(140, 150, 175, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 468, 212);

  // Badge pill
  ctx.fillStyle = canBuyNow ? '#C89B54' : '#4E556B';
  ctx.fillRect(156, 36, 200, 36);
  ctx.fillStyle = canBuyNow ? '#1A110B' : '#E2E6F0';
  ctx.font = 'bold 21px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(canBuyNow ? '★ 可擴建地塊 ★' : '需先解鎖相鄰區', 256, 54);

  // Plot Name
  ctx.fillStyle = canBuyNow ? '#F5DDA4' : '#C6CCDC';
  ctx.font = 'bold 38px "Noto Serif TC", serif';
  ctx.fillText(plot.name, 256, 122);

  // Subtitle + Price
  ctx.fillStyle = canBuyNow ? '#7AE3A2' : '#9AA3BA';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText(`$${plot.cost.toLocaleString()} 圓`, 256, 176);

  ctx.fillStyle = '#BBA896';
  ctx.font = '20px "Noto Sans TC", sans-serif';
  ctx.fillText(plot.subtitle, 256, 214);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLockedParcelTexture(wTiles: number, dTiles: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#252938';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural blueprint grid
  ctx.strokeStyle = 'rgba(226, 188, 118, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  // Diagonal hatch accents
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 6;
  for (let x = -256; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 256, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, wTiles / 4), Math.max(1, dTiles / 4));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class DioramaBuilder {
  readonly root = new THREE.Group();
  readonly lockedPlotsGroup = new THREE.Group();
  readonly walls: WallSegment[] = [];
  readonly lampBulbs: THREE.MeshStandardMaterial[] = [];
  readonly windowMats: THREE.MeshStandardMaterial[] = [];
  readonly sunShafts: THREE.Mesh[] = [];
  readonly marqueeMat: THREE.MeshStandardMaterial;

  private readonly campusGroup = new THREE.Group();
  private readonly perimeterGroup = new THREE.Group();
  private readonly floorMeshes: THREE.Mesh[] = [];
  private floorMat: THREE.MeshStandardMaterial;
  private floorCache: Record<FloorStyle, THREE.MeshStandardMaterial>;
  private wallCache: Record<WallStyle, THREE.MeshStandardMaterial>;
  private currentFloorStyle: FloorStyle = 'terrazzo';
  private currentWallStyle: WallStyle = 'brick_walnut';
  private currentPlotsSig = '';
  private currentScenarioId: ScenarioId | null = null;

  private readonly winTex: ReturnType<typeof createLeadedWindow>;
  private readonly sunShaftTex: THREE.CanvasTexture;
  private readonly crownMat: THREE.MeshStandardMaterial;
  private readonly brassMat: THREE.MeshStandardMaterial;
  private readonly kFloorMat: THREE.MeshStandardMaterial;
  private readonly paintingTextures: THREE.CanvasTexture[] = [];

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private campusDisposables: Array<{ dispose: () => void }> = [];
  private perimeterDisposables: Array<{ dispose: () => void }> = [];
  private campusWindowMats: THREE.MeshStandardMaterial[] = [];
  private perimeterWindowMats: THREE.MeshStandardMaterial[] = [];
  private campusSunShafts: THREE.Mesh[] = [];

  constructor() {
    // Pre-build swappable floor & wall PBR materials (1x1 base repeat so world-space UVs align seamlessly across all 4 expanded wings!)
    const tTerr = createFloorTerrazzo(1, 1);
    const tCheck = createFloorChecker(1, 1);
    const tParq = createFloorParquet(1, 1);
    const tTatami = createFloorTatamiHinoki(1, 1);
    this.floorCache = {
      terrazzo: this.regMat(new THREE.MeshStandardMaterial({ ...tTerr, bumpScale: 0.04, roughness: 0.85, metalness: 0.05 })),
      checker: this.regMat(new THREE.MeshStandardMaterial({ ...tCheck, bumpScale: 0.04, roughness: 0.72, metalness: 0.08 })),
      parquet: this.regMat(new THREE.MeshStandardMaterial({ ...tParq, bumpScale: 0.04, roughness: 0.82, metalness: 0.05 })),
      tatami_hinoki: this.regMat(new THREE.MeshStandardMaterial({ ...tTatami, bumpScale: 0.045, roughness: 0.84, metalness: 0.02 })),
    };
    this.floorMat = this.floorCache.terrazzo;

    const wBrick = createWallTexture('brick_walnut', 1);
    const wParis = createWallTexture('paris_cream', 1);
    const wTimber = createWallTexture('timber_warm', 1);
    const wShoji = createWallTexture('kyoto_shoji', 1);
    this.wallCache = {
      brick_walnut: this.regMat(new THREE.MeshStandardMaterial({ ...wBrick, bumpScale: 0.06, roughness: 0.9 })),
      paris_cream: this.regMat(new THREE.MeshStandardMaterial({ ...wParis, bumpScale: 0.04, roughness: 0.88 })),
      timber_warm: this.regMat(new THREE.MeshStandardMaterial({ ...wTimber, bumpScale: 0.05, roughness: 0.88 })),
      kyoto_shoji: this.regMat(new THREE.MeshStandardMaterial({ ...wShoji, bumpScale: 0.05, roughness: 0.82 })),
    };
    this.currentWallStyle = 'brick_walnut';

    for (const s of [tTerr, tCheck, tParq, tTatami, wBrick, wParis, wTimber, wShoji]) {
      this.disposables.push(s.map, s.roughnessMap, s.bumpMap);
    }

    this.winTex = createLeadedWindow();
    this.disposables.push(this.winTex.map, this.winTex.roughnessMap, this.winTex.bumpMap, this.winTex.emissiveMap!);
    this.sunShaftTex = createSunShaftTexture();
    this.disposables.push(this.sunShaftTex);
    this.crownMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#3D2419', roughness: 0.65 }));
    this.brassMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#B5893D', roughness: 0.35, metalness: 0.78 }));

    for (let i = 0; i < 3; i++) {
      const pTex = createFramedPainting(i);
      this.disposables.push(pTex);
      this.paintingTextures.push(pTex);
    }

    // 1. Expanded Floating Diorama Slate Foundation Plinth (covers full 20x18 campus cleanly)
    const plinthGeo = this.regGeo(new THREE.BoxGeometry(27.2, 0.95, 25.0));
    const plinthMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#1F1B22', roughness: 0.85, metalness: 0.15 }));
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(3.0, -0.52, -1.7);
    plinth.receiveShadow = true;
    this.root.add(plinth);

    // Subtle brass foundation trim band
    const trimGeo = this.regGeo(new THREE.BoxGeometry(27.35, 0.08, 25.15));
    const trim = new THREE.Mesh(trimGeo, this.brassMat);
    trim.position.set(3.0, -0.06, -1.7);
    this.root.add(trim);

    // Commercial subway-tile kitchen zone floor material (dynamically placed in syncUnlockedPlots by kitchenPlotId!)
    const kTex = createKitchenSubwayTile();
    this.disposables.push(kTex.map, kTex.roughnessMap, kTex.bumpMap);
    this.kFloorMat = this.regMat(new THREE.MeshStandardMaterial({ ...kTex, color: '#EAE2D7', roughness: 0.65, bumpScale: 0.02 }));

    // Subtle checkered restroom floor inlay (x=12..13, z=0..1)
    const rFloor = new THREE.Mesh(
      this.regGeo(new THREE.PlaneGeometry(2.0, 2.0)),
      this.regMat(new THREE.MeshStandardMaterial({ color: '#D8CFC2', roughness: 0.45 }))
    );
    rFloor.rotation.x = -Math.PI / 2;
    rFloor.position.set(6.0, 0.004, -5.0);
    rFloor.receiveShadow = true;
    this.root.add(rFloor);

    // 2. Exterior Cobblestone Street Apron + Extended Horizon Pavement (melts smoothly into FogExp2!)
    const cobbleTex = createStreetCobble(14, 10);
    this.disposables.push(cobbleTex.map, cobbleTex.roughnessMap, cobbleTex.bumpMap);
    const cobbleMat = this.regMat(new THREE.MeshStandardMaterial({ ...cobbleTex, bumpScale: 0.08, roughness: 0.85 }));
    const streetPlane = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(27.0, 24.8)), cobbleMat);
    streetPlane.rotation.x = -Math.PI / 2;
    streetPlane.position.set(3.0, -0.025, -1.7);
    streetPlane.receiveShadow = true;
    this.root.add(streetPlane);

    const outerApronMat = this.regMat(
      new THREE.MeshStandardMaterial({
        map: cobbleTex.map,
        color: '#565A68',
        roughness: 0.92,
        metalness: 0.04,
        fog: true,
      })
    );
    const outerApron = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(110, 110)), outerApronMat);
    outerApron.rotation.x = -Math.PI / 2;
    outerApron.position.set(3.0, -0.14, -1.7);
    outerApron.receiveShadow = true;
    this.root.add(outerApron);

    // South road curb strip & asphalt avenue with crosswalk (strictly outside red-carpet sidewalk z=6.1..8.53)
    const curbMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#7D7A76', roughness: 0.82 }));
    const curb = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(56.0, 0.08, 0.24)), curbMat);
    curb.position.set(3.0, 0.0, 8.95);
    curb.receiveShadow = true;
    this.root.add(curb);

    const roadTex = createSouthRoadTexture();
    this.disposables.push(roadTex);
    const roadMat = this.regMat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9, metalness: 0.05 }));
    const roadPlane = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(56.0, 3.6)), roadMat);
    roadPlane.rotation.x = -Math.PI / 2;
    roadPlane.position.set(3.0, -0.022, 10.9);
    roadPlane.receiveShadow = true;
    this.root.add(roadPlane);

    // 3. Iconic Bistro-2 Crimson Red-Carpet Sidewalk Promenade (front, z = +7.4)
    const carpetTex = createRedCarpet(14, 1);
    this.disposables.push(carpetTex.map, carpetTex.roughnessMap, carpetTex.bumpMap);
    const carpetMat = this.regMat(new THREE.MeshStandardMaterial({ ...carpetTex, bumpScale: 0.03, roughness: 0.9 }));
    const carpet = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(26.4, 0.04, 2.35)), carpetMat);
    carpet.position.set(3.0, 0.0, 7.35);
    carpet.receiveShadow = true;
    this.root.add(carpet);

    // Red Carpet Runner leading directly into Double Doors (x = -2.0)
    const welcomeMat = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(2.15, 0.045, 1.35)), carpetMat);
    welcomeMat.position.set(-2.0, 0.005, 6.2);
    welcomeMat.receiveShadow = true;
    this.root.add(welcomeMat);

    // Brass Queue Stanchions beside entrance
    for (const sx of [-3.35, -0.65]) {
      const post = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.78, 8)), this.brassMat);
      post.position.set(sx, 0.39, 6.55);
      post.castShadow = true;
      this.root.add(post);
      const knob = new THREE.Mesh(this.regGeo(new THREE.SphereGeometry(0.09, 8, 8)), this.brassMat);
      knob.position.set(sx, 0.82, 6.55);
      this.root.add(knob);
    }

    // 4. Victorian Exterior Streetlamps along the red-carpet curb
    const ironMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#1F1E24', roughness: 0.48, metalness: 0.75 }));
    for (const lx of [-5.8, 3.8, 11.8]) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.12, 0.18, 0.55, 8)), ironMat);
      base.position.y = 0.275;
      base.castShadow = true;
      g.add(base);
      const pole = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.05, 0.08, 2.5, 8)), ironMat);
      pole.position.y = 1.65;
      pole.castShadow = true;
      g.add(pole);
      const bulbMat = this.regMat(
        new THREE.MeshStandardMaterial({
          color: '#FFE6B0',
          emissive: new THREE.Color('#FFA94D'),
          emissiveIntensity: 2.2,
          roughness: 0.2,
        })
      );
      this.lampBulbs.push(bulbMat);
      const globe = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.32, 0.42, 0.32)), bulbMat);
      globe.position.y = 3.05;
      g.add(globe);
      const cap = new THREE.Mesh(this.regGeo(new THREE.ConeGeometry(0.3, 0.22, 4)), ironMat);
      cap.position.y = 3.35;
      cap.rotation.y = Math.PI / 4;
      g.add(cap);
      g.position.set(lx, 0, 8.65);
      this.root.add(g);
    }

    // 5. Scenario-themed outer-world perimeter framing (strictly outside 20x18 campus & sidewalk)
    this.root.add(this.perimeterGroup);

    // 6. Always-visible Entrance Doorway Frame, Awning & Glowing BISTRO Marquee Sign
    const signTex = createBistroMarqueeSign();
    this.disposables.push(signTex.map, signTex.emissiveMap);
    this.marqueeMat = this.regMat(
      new THREE.MeshStandardMaterial({
        map: signTex.map,
        emissiveMap: signTex.emissiveMap,
        emissive: new THREE.Color('#FFBA63'),
        emissiveIntensity: 2.2,
        roughness: 0.35,
      })
    );
    const awningTex = createAwningStripe();
    this.disposables.push(awningTex.map, awningTex.roughnessMap, awningTex.bumpMap);
    const awningMat = this.regMat(new THREE.MeshStandardMaterial({ ...awningTex, bumpScale: 0.04, roughness: 0.88 }));

    const doorGroup = new THREE.Group();
    const doorWood = this.regMat(new THREE.MeshStandardMaterial({ color: '#5E3422', roughness: 0.65 }));
    for (const dx of [-3.05, -0.95]) {
      const jamb = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.16, 1.65, 0.28)), doorWood);
      jamb.position.set(dx, 0.825, GRID_H / 2 + 0.12);
      jamb.castShadow = true;
      doorGroup.add(jamb);
    }
    const awning = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(3.2, 0.12, 1.25)), awningMat);
    awning.position.set(-2.0, 2.02, GRID_H / 2 + 0.72);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    doorGroup.add(awning);

    const marquee = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(2.5, 0.72, 0.16)), this.marqueeMat);
    marquee.position.set(-2.0, 2.48, GRID_H / 2 + 0.18);
    doorGroup.add(marquee);
    this.root.add(doorGroup);

    // Soft side-alley curb planters next to entrance (layered organic bushes, zero low-poly blobs!)
    const planterMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#5E3828', roughness: 0.85 }));
    const bushMatA = this.regMat(new THREE.MeshStandardMaterial({ color: '#2F6E42', roughness: 0.88 }));
    const bushMatB = this.regMat(new THREE.MeshStandardMaterial({ color: '#458A52', roughness: 0.85 }));
    for (const px of [-5.2, 1.4]) {
      const box = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.88, 0.44, 0.46)), planterMat);
      box.position.set(px, 0.22, 6.45);
      box.castShadow = true;
      this.root.add(box);
      const rim = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.94, 0.06, 0.52)), this.crownMat);
      rim.position.set(px, 0.46, 6.45);
      this.root.add(rim);
      for (const [ox, oy, oz, r, light] of [
        [-0.24, 0.62, 0.02, 0.22, false],
        [0, 0.68, -0.02, 0.25, true],
        [0.24, 0.61, 0.03, 0.22, false],
        [-0.1, 0.72, 0.08, 0.16, true],
        [0.14, 0.71, -0.06, 0.17, true],
      ] as const) {
        const puff = new THREE.Mesh(this.regGeo(new THREE.SphereGeometry(r, 10, 8)), light ? bushMatB : bushMatA);
        puff.scale.set(1.08, 0.82, 0.96);
        puff.position.set(px + ox, oy, 6.45 + oz);
        puff.castShadow = true;
        this.root.add(puff);
      }
    }

    this.root.add(this.campusGroup);
    this.root.add(this.lockedPlotsGroup);

    // Build initial starter campus & outer diorama theme
    this.syncUnlockedPlots([...DEFAULT_UNLOCKED_PLOTS], 'main');
    this.syncScenarioTheme('newyork');
  }

  private regPerimeter<T extends { dispose: () => void }>(d: T): T {
    this.perimeterDisposables.push(d);
    return d;
  }

  private clearPerimeter(): void {
    while (this.perimeterGroup.children.length > 0) {
      this.perimeterGroup.remove(this.perimeterGroup.children[0]);
    }
    for (const d of this.perimeterDisposables) d.dispose();
    this.perimeterDisposables = [];
    this.perimeterWindowMats = [];
  }

  /**
   * Builds lightweight scenario-themed outer-world buildings & instanced street trees
   * strictly outside the maximum expandable 20x18 campus (wx in [-7,13], wz in [-12,6]) and sidewalk.
   * Uses 12 draw calls here (+3 apron/curb/road = 15 total outer-world draw calls; +7 net vs old 8).
   */
  syncScenarioTheme(scenarioId: ScenarioId): void {
    if (this.currentScenarioId === scenarioId) return;
    this.currentScenarioId = scenarioId;
    this.clearPerimeter();

    const facade = createPerimeterFacadeTexture(scenarioId);
    this.regPerimeter(facade.map);
    this.regPerimeter(facade.emissiveMap);

    const bldgMat = this.regPerimeter(
      new THREE.MeshStandardMaterial({
        map: facade.map,
        emissiveMap: facade.emissiveMap,
        emissive: new THREE.Color('#FFBE70'),
        emissiveIntensity: 0.45,
        color: facade.wallTint,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    this.perimeterWindowMats.push(bldgMat);

    const roofMat = this.regPerimeter(
      new THREE.MeshStandardMaterial({
        color: facade.roofColor,
        roughness: 0.78,
        metalness: 0.14,
      })
    );

    const isHk = scenarioId === 'hongkong';
    const isJp = scenarioId === 'tokyo' || scenarioId === 'kyoto_jp';
    const isParis = scenarioId === 'paris';
    const hBoost = isHk ? 1.15 : 0;

    // [cx, cz, width, height, depth] — strictly outside wx [-7,13], wz [-12,6], sidewalk [6.1,8.7]
    const buildings: Array<[number, number, number, number, number]> = [
      [-9.8, -8.0, 2.8, 3.8 + hBoost, 6.4],   // West-North (inner x=-8.4)
      [-9.8, 0.4, 2.8, 3.1 + hBoost * 0.6, 8.6], // West-South (inner x=-8.4, z<=4.7)
      [15.4, -3.2, 2.8, 3.4 + hBoost, 14.0],  // East-Main (inner x=14.0, z<=3.8)
      [-3.2, -14.2, 7.4, 3.6 + hBoost * 0.8, 2.6], // North-West (inner z=-12.9)
      [7.0, -14.2, 8.8, 3.0 + hBoost, 2.6],   // North-East (inner z=-12.9)
    ];

    for (const [bx, bz, bw, bh, bd] of buildings) {
      const geo = this.regPerimeter(new THREE.BoxGeometry(bw, bh, bd));
      const mesh = new THREE.Mesh(geo, bldgMat);
      mesh.position.set(bx, bh * 0.5 - 0.14, bz);
      mesh.receiveShadow = true;
      this.perimeterGroup.add(mesh);

      // Scenario-specific roof cap / cornice / tapered Mansard or hipped timber eave
      const roofH = isParis ? 0.68 : isJp ? 0.42 : 0.24;
      const overhang = isJp ? 0.44 : isParis ? 0.14 : 0.22;
      const roofGeo = this.regPerimeter(
        isParis || isJp
          ? new THREE.CylinderGeometry(isJp ? 0.62 : 0.78, 1.0, roofH, 4)
          : new THREE.BoxGeometry(bw + overhang, roofH, bd + overhang)
      );
      if (isParis || isJp) {
        roofGeo.rotateY(Math.PI / 4);
      }
      const roof = new THREE.Mesh(roofGeo, roofMat);
      if (isParis || isJp) {
        roof.scale.set((bw + overhang) * Math.SQRT1_2, 1, (bd + overhang) * Math.SQRT1_2);
      }
      roof.position.set(bx, bh - 0.14 + roofH * 0.48, bz);
      this.perimeterGroup.add(roof);
    }

    // 6 stylized outer-avenue street trees using 2 InstancedMeshes (2 draw calls total)
    const treeCoords: Array<[number, number, number]> = [
      [-11.8, 7.5, 1.05],
      [-7.4, 13.1, 0.96],
      [2.0, 13.1, 1.08],
      [11.6, 13.1, 0.94],
      [17.8, 7.5, 1.0],
      [17.6, 1.2, 1.1],
    ];
    const trunkGeo = this.regPerimeter(new THREE.CylinderGeometry(0.1, 0.14, 1.2, 6));
    const trunkMat = this.regPerimeter(new THREE.MeshStandardMaterial({ color: '#4A3428', roughness: 0.9 }));
    const canopyGeo = this.regPerimeter(new THREE.DodecahedronGeometry(0.68, 0));
    const canopyMat = this.regPerimeter(
      new THREE.MeshStandardMaterial({ color: facade.treeColor, roughness: 0.88, metalness: 0.02 })
    );

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
    const dummy = new THREE.Object3D();
    treeCoords.forEach(([tx, tz, sc], idx) => {
      dummy.position.set(tx, 0.56 * sc - 0.1, tz);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx, 1.48 * sc - 0.1, tz);
      dummy.scale.set(sc * 1.1, sc * 0.92, sc * 1.05);
      dummy.updateMatrix();
      canopies.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    this.perimeterGroup.add(trunks, canopies);
  }

  private regCampus<T extends { dispose: () => void }>(d: T): T {
    this.campusDisposables.push(d);
    return d;
  }

  private clearCampus(): void {
    while (this.campusGroup.children.length > 0) {
      this.campusGroup.remove(this.campusGroup.children[0]);
    }
    while (this.lockedPlotsGroup.children.length > 0) {
      this.lockedPlotsGroup.remove(this.lockedPlotsGroup.children[0]);
    }
    for (const d of this.campusDisposables) d.dispose();
    this.campusDisposables = [];
    this.walls.length = 0;
    this.floorMeshes.length = 0;
    this.campusWindowMats = [];
    this.campusSunShafts = [];
  }

  /** Scale horizontal U coordinate on a wall BoxGeometry proportionally to span length so bricks & shoji never squish on narrow wings */
  private applyProportionalWallUvs(geo: THREE.BoxGeometry, spanLength: number): THREE.BoxGeometry {
    const uv = geo.attributes.uv;
    const repeatX = Math.max(0.5, spanLength / 3.5);
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, uv.getX(i) * repeatX);
    }
    uv.needsUpdate = true;
    return geo;
  }

  syncUnlockedPlots(unlockedPlots: ReadonlyArray<PlotId>, kitchenPlotId: PlotId = 'main'): void {
    const sig = `${[...unlockedPlots].sort().join(',')}|k:${kitchenPlotId}`;
    if (sig === this.currentPlotsSig) return;
    this.currentPlotsSig = sig;
    this.clearCampus();

    const H = 2.85;
    const T = 0.24;

    const addWindowAndShaft = (parent: THREE.Group, x: number, y: number, z: number, rotY: number) => {
      const wMat = this.regCampus(
        new THREE.MeshStandardMaterial({
          map: this.winTex.map,
          roughnessMap: this.winTex.roughnessMap,
          bumpMap: this.winTex.bumpMap,
          emissiveMap: this.winTex.emissiveMap,
          emissive: new THREE.Color('#FFBA63'),
          emissiveIntensity: 0.4,
          roughness: 0.3,
        })
      );
      this.campusWindowMats.push(wMat);
      const win = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(1.65, 1.5, 0.28)), wMat);
      win.position.set(x, y, z);
      win.rotation.y = rotY;
      parent.add(win);

      const shaftGeo = this.regCampus(new THREE.PlaneGeometry(1.65, 4.4));
      const shaftMat = this.regCampus(
        new THREE.MeshBasicMaterial({
          map: this.sunShaftTex,
          color: '#FFE3B0',
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
      );
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      if (rotY !== 0) {
        shaft.position.set(x + 1.35, y - 0.58, z);
        shaft.rotation.order = 'YXZ';
        shaft.rotation.set(-0.58, Math.PI / 2, 0);
      } else {
        shaft.position.set(x, y - 0.58, z + 1.35);
        shaft.rotation.set(-0.58, 0, 0);
      }
      parent.add(shaft);
      this.campusSunShafts.push(shaft);
    };

    const addWallSpan = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      outwardX: number,
      outwardZ: number,
      decorateBack = false,
      isEntranceWall = false
    ) => {
      const grp = new THREE.Group();
      const fadeMeshes: THREE.Mesh[] = [];
      const horizontal = Math.abs(outwardZ) > 0.5;
      const wallMat = this.wallCache[this.currentWallStyle];

      if (horizontal) {
        const len = x1 - x0;
        const cx = (x0 + x1) * 0.5;
        const cz = z0 + outwardZ * (T / 2);

        if (isEntranceWall) {
          // Split around the classic double doors x ∈ [-3.0, -1.0]
          const leftLen = -3.0 - x0;
          const rightLen = x1 - -1.0;
          if (leftLen > 0.1) {
            const mL = new THREE.Mesh(
              this.regCampus(this.applyProportionalWallUvs(new THREE.BoxGeometry(leftLen, H, T), leftLen)),
              wallMat
            );
            mL.position.set(x0 + leftLen / 2, H / 2, cz);
            mL.castShadow = true;
            grp.add(mL);
            fadeMeshes.push(mL);
          }
          if (rightLen > 0.1) {
            const mR = new THREE.Mesh(
              this.regCampus(this.applyProportionalWallUvs(new THREE.BoxGeometry(rightLen, H, T), rightLen)),
              wallMat
            );
            mR.position.set(-1.0 + rightLen / 2, H / 2, cz);
            mR.castShadow = true;
            grp.add(mR);
            fadeMeshes.push(mR);
          }
        } else {
          const m = new THREE.Mesh(
            this.regCampus(this.applyProportionalWallUvs(new THREE.BoxGeometry(len + T, H, T), len + T)),
            wallMat
          );
          m.position.set(cx, H / 2, cz);
          m.castShadow = true;
          m.receiveShadow = true;
          grp.add(m);
          fadeMeshes.push(m);

          if (decorateBack) {
            const crown = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(len + T + 0.14, 0.16, T + 0.14)), this.crownMat);
            crown.position.set(cx, H + 0.04, cz);
            grp.add(crown);
            // Windows evenly spaced along north exterior walls
            const winCount = Math.max(1, Math.floor(len / 4.8));
            for (let i = 0; i < winCount; i++) {
              const wx = x0 + ((i + 0.5) / winCount) * len;
              addWindowAndShaft(grp, wx, 1.65, cz + 0.02, 0);
            }
            if (len >= 6) {
              const pMesh = new THREE.Mesh(
                this.regCampus(new THREE.BoxGeometry(1.05, 0.78, 0.06)),
                this.regCampus(new THREE.MeshStandardMaterial({ map: this.paintingTextures[0], roughness: 0.48 }))
              );
              pMesh.position.set(cx, 1.78, z0 + 0.04);
              grp.add(pMesh);
            }
          }
        }
      } else {
        const len = z1 - z0;
        const cz = (z0 + z1) * 0.5;
        const cx = x0 + outwardX * (T / 2);
        const m = new THREE.Mesh(
          this.regCampus(this.applyProportionalWallUvs(new THREE.BoxGeometry(T, H, len + T), len + T)),
          wallMat
        );
        m.position.set(cx, H / 2, cz);
        m.castShadow = true;
        m.receiveShadow = true;
        grp.add(m);
        fadeMeshes.push(m);

        if (decorateBack) {
          const crown = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(T + 0.14, 0.16, len + T + 0.14)), this.crownMat);
          crown.position.set(cx, H + 0.04, cz);
          grp.add(crown);
          const winCount = Math.max(1, Math.floor(len / 4.8));
          for (let i = 0; i < winCount; i++) {
            const wz = z0 + ((i + 0.5) / winCount) * len;
            addWindowAndShaft(grp, cx + 0.02, 1.65, wz, Math.PI / 2);
          }
          if (len >= 6) {
            const pWest = new THREE.Mesh(
              this.regCampus(new THREE.BoxGeometry(0.06, 0.78, 1.05)),
              this.regCampus(new THREE.MeshStandardMaterial({ map: this.paintingTextures[2], roughness: 0.48 }))
            );
            pWest.position.set(x0 + 0.04, 1.78, cz);
            grp.add(pWest);
          }
        }
      }

      this.campusGroup.add(grp);
      this.walls.push({
        group: grp,
        outwardNormal: new THREE.Vector2(outwardX, outwardZ),
        currentScale: outwardX > 0 || outwardZ > 0 ? 0.14 : 1.0,
        isEntrance: isEntranceWall,
        fadeMeshes,
      });
    };

    // 1. Render Seamless World-Space UV Floors & Outer Perimeter Walls for EVERY owned plot!
    for (const plot of PLOT_CATALOG) {
      const pw = plot.x1 - plot.x0;
      const pd = plot.z1 - plot.z0;
      const wx0 = plot.x0 - GRID_W / 2;
      const wx1 = plot.x1 - GRID_W / 2;
      const wz0 = plot.z0 - GRID_H / 2;
      const wz1 = plot.z1 - GRID_H / 2;
      const cx = (wx0 + wx1) * 0.5;
      const cz = (wz0 + wz1) * 0.5;

      const owned = unlockedPlots.includes(plot.id);

      if (owned) {
        // Interior floor slab with WORLD-ALIGNED UVs so tatami, terrazzo, marble & parquet align 100% seamlessly across all 4 wings!
        const fGeo = this.regCampus(new THREE.PlaneGeometry(pw, pd));
        const posAttr = fGeo.attributes.position;
        const uvAttr = fGeo.attributes.uv;
        for (let i = 0; i < posAttr.count; i++) {
          const worldX = cx + posAttr.getX(i);
          const worldZ = cz - posAttr.getY(i);
          uvAttr.setXY(i, (worldX + GRID_W / 2) * 0.5, -(worldZ + GRID_H / 2) * 0.5);
        }
        uvAttr.needsUpdate = true;

        const fMesh = new THREE.Mesh(fGeo, this.floorMat);
        fMesh.rotation.x = -Math.PI / 2;
        fMesh.position.set(cx, 0, cz);
        fMesh.receiveShadow = true;
        fMesh.name = `bistro_floor_${plot.id}`;
        this.campusGroup.add(fMesh);
        this.floorMeshes.push(fMesh);

        // Dynamic Commercial Kitchen Subway-Tile Zone Inlay (follows player's planned kitchenPlotId!)
        if (plot.id === kitchenPlotId) {
          const kBounds =
            plot.id === 'main'
              ? { kw: 4.0, kd: 5.0, kx: 5.0, kz: 3.5 }
              : plot.id === 'east_wing'
                ? { kw: 5.0, kd: 10.0, kx: cx + 0.3, kz: cz }
                : plot.id === 'north_wing'
                  ? { kw: pw - 1.2, kd: pd - 0.8, kx: cx, kz: cz }
                  : { kw: pw - 0.6, kd: pd - 0.8, kx: cx, kz: cz };
          const nk = new THREE.Mesh(this.regCampus(new THREE.PlaneGeometry(kBounds.kw, kBounds.kd)), this.kFloorMat);
          nk.rotation.x = -Math.PI / 2;
          nk.position.set(kBounds.kx, 0.004, kBounds.kz);
          nk.receiveShadow = true;
          this.campusGroup.add(nk);
        }

        // Check each of the 4 perimeter edges: build exterior wall only if neighbor plot is NOT owned;
        // otherwise place a flush brass threshold strip between the seamlessly merged rooms!
        const hasNorth = isTileOwned(plot.x0, plot.z0 - 1, unlockedPlots);
        const hasSouth = isTileOwned(plot.x0, plot.z1, unlockedPlots);
        const hasWest = isTileOwned(plot.x0 - 1, plot.z0, unlockedPlots);
        const hasEast = isTileOwned(plot.x1, plot.z0, unlockedPlots);

        if (!hasNorth) {
          addWallSpan(wx0, wx1, wz0, wz0, 0, -1, true, false);
        } else {
          // Brass floor threshold strip along merged North seam
          const seam = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(pw - 0.08, 0.014, 0.12)), this.brassMat);
          seam.position.set(cx, 0.007, wz0);
          this.campusGroup.add(seam);
        }
        if (!hasSouth) {
          addWallSpan(wx0, wx1, wz1, wz1, 0, 1, false, plot.id === 'main');
        }
        if (!hasWest) {
          addWallSpan(wx0, wx0, wz0, wz1, -1, 0, true, false);
        } else {
          // Brass floor threshold strip along merged West seam
          const seam = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(0.12, 0.014, pd - 0.08)), this.brassMat);
          seam.position.set(wx0, 0.007, cz);
          this.campusGroup.add(seam);
        }
        if (!hasEast) {
          addWallSpan(wx1, wx1, wz0, wz1, 1, 0, false, false);
        }
      } else {
        // Two Point–style purchasable plot parcel!
        const unlockable = canUnlockPlot(plot.id, unlockedPlots).ok;
        const parcelGrp = new THREE.Group();
        parcelGrp.userData = { plotId: plot.id };

        const pTex = this.regCampus(createLockedParcelTexture(pw, pd));
        const pMat = this.regCampus(
          new THREE.MeshStandardMaterial({
            map: pTex,
            roughness: 0.9,
            transparent: true,
            opacity: unlockable ? 0.92 : 0.7,
          })
        );
        const slab = new THREE.Mesh(this.regCampus(new THREE.PlaneGeometry(pw - 0.16, pd - 0.16)), pMat);
        slab.rotation.x = -Math.PI / 2;
        slab.position.set(cx, 0.006, cz);
        slab.userData = { plotId: plot.id };
        parcelGrp.add(slab);

        // Glowing brass / slate perimeter frame
        const borderColor = unlockable ? '#E8BF6E' : '#636B82';
        const borderMat = this.regCampus(
          new THREE.MeshBasicMaterial({
            color: borderColor,
            transparent: true,
            opacity: unlockable ? 0.82 : 0.42,
          })
        );
        const bw = 0.12;
        const topB = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(pw - 0.12, 0.03, bw)), borderMat);
        topB.position.set(cx, 0.02, wz0 + 0.12);
        const botB = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(pw - 0.12, 0.03, bw)), borderMat);
        botB.position.set(cx, 0.02, wz1 - 0.12);
        const leftB = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(bw, 0.03, pd - 0.12)), borderMat);
        leftB.position.set(wx0 + 0.12, 0.02, cz);
        const rightB = new THREE.Mesh(this.regCampus(new THREE.BoxGeometry(bw, 0.03, pd - 0.12)), borderMat);
        rightB.position.set(wx1 - 0.12, 0.02, cz);
        parcelGrp.add(topB, botB, leftB, rightB);

        // Corner surveyor posts
        const postGeo = this.regCampus(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6));
        const corners: Array<[number, number]> = [
          [wx0 + 0.2, wz0 + 0.2],
          [wx1 - 0.2, wz0 + 0.2],
          [wx0 + 0.2, wz1 - 0.2],
          [wx1 - 0.2, wz1 - 0.2],
        ];
        for (const [sx, sz] of corners) {
          const post = new THREE.Mesh(postGeo, borderMat);
          post.position.set(sx, 0.275, sz);
          parcelGrp.add(post);
        }

        // Readable Two Point–style "可擴建地塊" floor plaque
        const plaqueTex = this.regCampus(createPlotPlaqueTexture(plot, unlockable));
        const plaqueMat = this.regCampus(
          new THREE.MeshBasicMaterial({
            map: plaqueTex,
            transparent: true,
            opacity: unlockable ? 0.96 : 0.72,
          })
        );
        const plaqueW = Math.min(pw - 0.7, 5.2);
        const plaqueD = plaqueW * 0.5;
        const plaque = new THREE.Mesh(this.regCampus(new THREE.PlaneGeometry(plaqueW, plaqueD)), plaqueMat);
        plaque.rotation.x = -Math.PI / 2;
        plaque.position.set(cx, 0.03, cz);
        plaque.userData = { plotId: plot.id };
        parcelGrp.add(plaque);

        this.lockedPlotsGroup.add(parcelGrp);
      }
    }
  }

  applySurfaceTheme(theme: SurfaceTheme): void {
    if (theme.floorStyle !== this.currentFloorStyle) {
      this.currentFloorStyle = theme.floorStyle;
      this.floorMat = this.floorCache[theme.floorStyle];
      for (const fm of this.floorMeshes) {
        fm.material = this.floorMat;
      }
    }
    if (theme.wallStyle !== this.currentWallStyle) {
      this.currentWallStyle = theme.wallStyle;
      const mat = this.wallCache[theme.wallStyle];
      for (const w of this.walls) {
        for (const m of w.fadeMeshes) m.material = mat;
      }
    }
  }

  updateCutawayAndLights(
    cameraForwardXZ: THREE.Vector3,
    lampFactor: number,
    windowFactor: number,
    shaftFactor: number,
    dt: number
  ): void {
    const lerpAlpha = 1 - Math.exp(-9.0 * dt);
    for (const wall of this.walls) {
      const dot = wall.outwardNormal.x * cameraForwardXZ.x + wall.outwardNormal.y * cameraForwardXZ.z;
      const targetScale = dot >= -0.05 ? 1.0 : 0.14;
      wall.currentScale += (targetScale - wall.currentScale) * lerpAlpha;
      wall.group.scale.y = wall.currentScale;
    }

    for (const m of this.lampBulbs) {
      m.emissiveIntensity = 1.15 + lampFactor * 1.45;
    }
    for (const m of this.windowMats) {
      m.emissiveIntensity = 0.32 + windowFactor * 1.15;
    }
    for (const m of this.campusWindowMats) {
      m.emissiveIntensity = 0.32 + windowFactor * 1.15;
    }
    for (const m of this.perimeterWindowMats) {
      m.emissiveIntensity = 0.32 + windowFactor * 1.15;
    }
    this.marqueeMat.emissiveIntensity = 1.35 + lampFactor * 0.9;
    for (const s of this.sunShafts) {
      (s.material as THREE.MeshBasicMaterial).opacity = shaftFactor * 0.26;
      s.visible = shaftFactor > 0.02;
    }
    for (const s of this.campusSunShafts) {
      (s.material as THREE.MeshBasicMaterial).opacity = shaftFactor * 0.26;
      s.visible = shaftFactor > 0.02;
    }
  }

  private regGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposables.push(g);
    return g;
  }

  private regMat<T extends THREE.Material>(m: T): T {
    this.disposables.push(m);
    return m;
  }

  dispose(): void {
    this.clearCampus();
    this.clearPerimeter();
    for (const d of this.disposables) d.dispose();
  }
}
