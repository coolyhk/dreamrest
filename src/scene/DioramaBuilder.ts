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
import type { FloorStyle, PlotDef, PlotId, SurfaceTheme, WallStyle } from '../sim/types';

export interface WallSegment {
  group: THREE.Group;
  outwardNormal: THREE.Vector2; // XZ outward normal
  currentScale: number;
  isEntrance?: boolean;
  fadeMeshes: THREE.Mesh[];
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
  private readonly floorMeshes: THREE.Mesh[] = [];
  private floorMat: THREE.MeshStandardMaterial;
  private floorCache: Record<FloorStyle, THREE.MeshStandardMaterial>;
  private wallCache: Record<WallStyle, THREE.MeshStandardMaterial>;
  private currentFloorStyle: FloorStyle = 'terrazzo';
  private currentWallStyle: WallStyle = 'brick_walnut';
  private currentPlotsSig = '';

  private readonly winTex: ReturnType<typeof createLeadedWindow>;
  private readonly crownMat: THREE.MeshStandardMaterial;
  private readonly brassMat: THREE.MeshStandardMaterial;
  private readonly kFloorMat: THREE.MeshStandardMaterial;
  private readonly paintingTextures: THREE.CanvasTexture[] = [];

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private campusDisposables: Array<{ dispose: () => void }> = [];
  private campusWindowMats: THREE.MeshStandardMaterial[] = [];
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

    // 2. Exterior Cobblestone Street Apron
    const cobbleTex = createStreetCobble(14, 10);
    this.disposables.push(cobbleTex.map, cobbleTex.roughnessMap, cobbleTex.bumpMap);
    const cobbleMat = this.regMat(new THREE.MeshStandardMaterial({ ...cobbleTex, bumpScale: 0.08, roughness: 0.85 }));
    const streetPlane = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(27.0, 24.8)), cobbleMat);
    streetPlane.rotation.x = -Math.PI / 2;
    streetPlane.position.set(3.0, -0.025, -1.7);
    streetPlane.receiveShadow = true;
    this.root.add(streetPlane);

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

    // 5. Distant Neighbor Urban Silhouette Blocks (safely outside the full 20x18 campus)
    const cityMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#272936', roughness: 0.9 }));
    const blocks: Array<[number, number, number, number, number, number]> = [
      [-9.4, 1.3, -4.5, 2.6, 2.6, 9.2],
      [15.2, 1.0, -3.0, 2.4, 2.0, 9.8],
      [-3.5, 1.4, -13.3, 6.2, 2.8, 1.8],
      [7.2, 1.1, -13.3, 7.2, 2.2, 1.8],
    ];
    for (const [bx, by, bz, bw, bh, bd] of blocks) {
      const m = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(bw, bh, bd)), cityMat);
      m.position.set(bx, by - 0.1, bz);
      m.receiveShadow = true;
      this.root.add(m);
      const winMat = this.regMat(
        new THREE.MeshStandardMaterial({ color: '#FFB86B', emissive: '#FF9A40', emissiveIntensity: 1.4 })
      );
      this.windowMats.push(winMat);
      const wPatch = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(0.45, 0.55)), winMat);
      wPatch.position.set(bx + (bx < 0 ? bw / 2 + 0.02 : -bw / 2 - 0.02), by + 0.25, bz + 1.0);
      wPatch.rotation.y = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.root.add(wPatch);
    }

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

    // Build initial starter campus
    this.syncUnlockedPlots([...DEFAULT_UNLOCKED_PLOTS], 'main');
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

      const shaftGeo = this.regCampus(new THREE.PlaneGeometry(1.5, 4.2));
      const shaftMat = this.regCampus(
        new THREE.MeshBasicMaterial({
          color: '#FFE3B0',
          transparent: true,
          opacity: 0.08,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
      );
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      if (rotY !== 0) {
        shaft.position.set(x + 1.5, y - 0.55, z);
        shaft.rotation.set(0, Math.PI / 2, -0.58);
      } else {
        shaft.position.set(x, y - 0.55, z + 1.5);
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
      m.emissiveIntensity = 0.7 + lampFactor * 1.45;
    }
    for (const m of this.windowMats) {
      m.emissiveIntensity = 0.15 + windowFactor * 1.05;
    }
    for (const m of this.campusWindowMats) {
      m.emissiveIntensity = 0.15 + windowFactor * 1.05;
    }
    this.marqueeMat.emissiveIntensity = 1.2 + lampFactor * 0.9;
    for (const s of this.sunShafts) {
      (s.material as THREE.MeshBasicMaterial).opacity = shaftFactor * 0.1;
      s.visible = shaftFactor > 0.04;
    }
    for (const s of this.campusSunShafts) {
      (s.material as THREE.MeshBasicMaterial).opacity = shaftFactor * 0.1;
      s.visible = shaftFactor > 0.04;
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
    for (const d of this.disposables) d.dispose();
  }
}
