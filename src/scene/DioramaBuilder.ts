import * as THREE from 'three';
import {
  createAwningStripe,
  createBistroMarqueeSign,
  createFloorChecker,
  createFloorParquet,
  createFloorTerrazzo,
  createFramedPainting,
  createKitchenSubwayTile,
  createLeadedWindow,
  createRedCarpet,
  createStreetCobble,
  createWallTexture,
} from '../art/textures/pbrGenerator';
import { GRID_H, GRID_W } from '../sim/gridMath';
import type { FloorStyle, SurfaceTheme, WallStyle } from '../sim/types';

export interface WallSegment {
  group: THREE.Group;
  outwardNormal: THREE.Vector2; // XZ outward normal
  currentScale: number;
  isEntrance?: boolean;
  fadeMeshes: THREE.Mesh[];
}

export class DioramaBuilder {
  readonly root = new THREE.Group();
  readonly walls: WallSegment[] = [];
  readonly lampBulbs: THREE.MeshStandardMaterial[] = [];
  readonly windowMats: THREE.MeshStandardMaterial[] = [];
  readonly sunShafts: THREE.Mesh[] = [];
  readonly marqueeMat: THREE.MeshStandardMaterial;

  private floorMat: THREE.MeshStandardMaterial;
  private floorCache: Record<FloorStyle, THREE.MeshStandardMaterial>;
  private wallCache: Record<WallStyle, THREE.MeshStandardMaterial>;
  private currentFloorStyle: FloorStyle = 'terrazzo';
  private currentWallStyle: WallStyle = 'brick_walnut';

  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    // Pre-build swappable floor & wall PBR materials
    const tTerr = createFloorTerrazzo(7, 6);
    const tCheck = createFloorChecker(7, 6);
    const tParq = createFloorParquet(7, 6);
    this.floorCache = {
      terrazzo: this.regMat(new THREE.MeshStandardMaterial({ ...tTerr, bumpScale: 0.04, roughness: 0.85, metalness: 0.05 })),
      checker: this.regMat(new THREE.MeshStandardMaterial({ ...tCheck, bumpScale: 0.04, roughness: 0.72, metalness: 0.08 })),
      parquet: this.regMat(new THREE.MeshStandardMaterial({ ...tParq, bumpScale: 0.04, roughness: 0.82, metalness: 0.05 })),
    };
    this.floorMat = this.floorCache.terrazzo;

    const wBrick = createWallTexture('brick_walnut', 4);
    const wParis = createWallTexture('paris_cream', 4);
    const wTimber = createWallTexture('timber_warm', 4);
    this.wallCache = {
      brick_walnut: this.regMat(new THREE.MeshStandardMaterial({ ...wBrick, bumpScale: 0.06, roughness: 0.9 })),
      paris_cream: this.regMat(new THREE.MeshStandardMaterial({ ...wParis, bumpScale: 0.04, roughness: 0.88 })),
      timber_warm: this.regMat(new THREE.MeshStandardMaterial({ ...wTimber, bumpScale: 0.05, roughness: 0.88 })),
    };
    this.currentWallStyle = 'brick_walnut';

    // Track textures for clean disposal
    for (const s of [tTerr, tCheck, tParq, wBrick, wParis, wTimber]) {
      this.disposables.push(s.map, s.roughnessMap, s.bumpMap);
    }

    // 1. Floating Diorama Slate Foundation Plinth
    const plinthGeo = this.regGeo(new THREE.BoxGeometry(GRID_W + 6.4, 0.95, GRID_H + 6.6));
    const plinthMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#1F1B22', roughness: 0.85, metalness: 0.15 }));
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -0.52, 1.3);
    plinth.receiveShadow = true;
    this.root.add(plinth);

    // Subtle brass foundation trim band
    const trimGeo = this.regGeo(new THREE.BoxGeometry(GRID_W + 6.55, 0.08, GRID_H + 6.75));
    const brassMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#B5893D', roughness: 0.35, metalness: 0.78 }));
    const trim = new THREE.Mesh(trimGeo, brassMat);
    trim.position.set(0, -0.06, 1.3);
    this.root.add(trim);

    // 2. Interior Main Floor (14 x 12)
    const floorGeo = this.regGeo(new THREE.PlaneGeometry(GRID_W, GRID_H));
    const floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    floorMesh.name = 'bistro_floor';
    this.root.add(floorMesh);
    this.floorMeshRef = floorMesh;

    // Distinct glossy subway-tile kitchen zone floor inlay (x=10..13, z=7..11)
    const kTex = createKitchenSubwayTile();
    this.disposables.push(kTex.map, kTex.roughnessMap, kTex.bumpMap);
    const kFloorGeo = this.regGeo(new THREE.PlaneGeometry(4.0, 5.0));
    const kFloorMat = this.regMat(new THREE.MeshStandardMaterial({ ...kTex, color: '#EAE2D7', roughness: 0.65, bumpScale: 0.02 }));
    const kFloor = new THREE.Mesh(kFloorGeo, kFloorMat);
    kFloor.rotation.x = -Math.PI / 2;
    kFloor.position.set(5.0, 0.004, 3.5);
    kFloor.receiveShadow = true;
    this.root.add(kFloor);

    // Subtle checkered restroom floor inlay (x=12..13, z=0..1)
    const rFloorGeo = this.regGeo(new THREE.PlaneGeometry(2.0, 2.0));
    const rFloorMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#D8CFC2', roughness: 0.45 }));
    const rFloor = new THREE.Mesh(rFloorGeo, rFloorMat);
    rFloor.rotation.x = -Math.PI / 2;
    rFloor.position.set(6.0, 0.004, -5.0);
    rFloor.receiveShadow = true;
    this.root.add(rFloor);

    // 3. Exterior Cobblestone Street Apron
    const cobbleTex = createStreetCobble(10, 4);
    this.disposables.push(cobbleTex.map, cobbleTex.roughnessMap, cobbleTex.bumpMap);
    const cobbleMat = this.regMat(new THREE.MeshStandardMaterial({ ...cobbleTex, bumpScale: 0.08, roughness: 0.85 }));
    const streetPlane = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(GRID_W + 6.2, GRID_H + 6.4)), cobbleMat);
    streetPlane.rotation.x = -Math.PI / 2;
    streetPlane.position.set(0, -0.025, 1.3);
    streetPlane.receiveShadow = true;
    this.root.add(streetPlane);

    // 4. Iconic Bistro-2 Crimson Red-Carpet Sidewalk Promenade (front-left, z = +7.4)
    const carpetTex = createRedCarpet(10, 1);
    this.disposables.push(carpetTex.map, carpetTex.roughnessMap, carpetTex.bumpMap);
    const carpetMat = this.regMat(new THREE.MeshStandardMaterial({ ...carpetTex, bumpScale: 0.03, roughness: 0.9 }));
    const carpet = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(GRID_W + 5.8, 0.04, 2.35)), carpetMat);
    carpet.position.set(0, 0.0, 7.35);
    carpet.receiveShadow = true;
    this.root.add(carpet);

    // Red Carpet Runner leading directly into Double Doors (x = -2.0)
    const welcomeMat = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(2.15, 0.045, 1.35)), carpetMat);
    welcomeMat.position.set(-2.0, 0.005, 6.2);
    welcomeMat.receiveShadow = true;
    this.root.add(welcomeMat);

    // Brass Queue Stanchions beside entrance
    for (const sx of [-3.35, -0.65]) {
      const post = new THREE.Mesh(this.regGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.78, 8)), brassMat);
      post.position.set(sx, 0.39, 6.55);
      post.castShadow = true;
      this.root.add(post);
      const knob = new THREE.Mesh(this.regGeo(new THREE.SphereGeometry(0.09, 8, 8)), brassMat);
      knob.position.set(sx, 0.82, 6.55);
      this.root.add(knob);
    }

    // 5. Victorian Exterior Streetlamps along the red-carpet curb
    const ironMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#1F1E24', roughness: 0.48, metalness: 0.75 }));
    for (const lx of [-5.8, 3.8]) {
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

    // 6. Subtle Surrounding Neighbor Building Rooftop Blocks (echoing Bistro-2 urban corner!)
    const cityMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#272936', roughness: 0.9 }));
    const blocks: Array<[number, number, number, number, number, number]> = [
      [-9.2, 1.3, -4.2, 3.2, 2.6, 7.2],
      [9.1, 1.0, -3.5, 3.0, 2.0, 5.8],
      [-5.5, 1.5, -8.3, 5.6, 3.0, 2.8],
      [2.8, 1.1, -8.4, 6.2, 2.2, 2.6],
    ];
    for (const [bx, by, bz, bw, bh, bd] of blocks) {
      const m = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(bw, bh, bd)), cityMat);
      m.position.set(bx, by - 0.1, bz);
      m.receiveShadow = true;
      this.root.add(m);
      // Warm tiny distant lit windows on side buildings
      const winMat = this.regMat(
        new THREE.MeshStandardMaterial({ color: '#FFB86B', emissive: '#FF9A40', emissiveIntensity: 1.4 })
      );
      this.windowMats.push(winMat);
      const wPatch = new THREE.Mesh(this.regGeo(new THREE.PlaneGeometry(0.45, 0.55)), winMat);
      wPatch.position.set(bx + (bx < 0 ? bw / 2 + 0.02 : -bw / 2 - 0.02), by + 0.25, bz + 1.0);
      wPatch.rotation.y = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.root.add(wPatch);
    }

    // 7. Four Smart Cutaway Perimeter Walls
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
    this.buildWalls();

    // Soft side-alley curb planter accent next to entrance
    const planterMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#5E3828', roughness: 0.85 }));
    const bushMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#336E45', roughness: 0.85 }));
    for (const px of [-5.2, 1.4]) {
      const box = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(0.85, 0.48, 0.45)), planterMat);
      box.position.set(px, 0.24, 6.45);
      box.castShadow = true;
      this.root.add(box);
      const bush = new THREE.Mesh(this.regGeo(new THREE.DodecahedronGeometry(0.32, 0)), bushMat);
      bush.position.set(px, 0.65, 6.45);
      bush.scale.set(1.25, 0.8, 0.8);
      bush.castShadow = true;
      this.root.add(bush);
    }
  }

  private floorMeshRef: THREE.Mesh;

  private buildWalls(): void {
    const H = 2.85;
    const T = 0.24;
    const winTex = createLeadedWindow();
    this.disposables.push(winTex.map, winTex.roughnessMap, winTex.bumpMap, winTex.emissiveMap!);
    const awningTex = createAwningStripe();
    this.disposables.push(awningTex.map, awningTex.roughnessMap, awningTex.bumpMap);
    const awningMat = this.regMat(new THREE.MeshStandardMaterial({ ...awningTex, bumpScale: 0.04, roughness: 0.88 }));

    const crownMat = this.regMat(new THREE.MeshStandardMaterial({ color: '#3D2419', roughness: 0.65 }));

    const addWindowAndShaft = (parent: THREE.Group, x: number, y: number, z: number, rotY: number) => {
      const wMat = this.regMat(
        new THREE.MeshStandardMaterial({
          map: winTex.map,
          roughnessMap: winTex.roughnessMap,
          bumpMap: winTex.bumpMap,
          emissiveMap: winTex.emissiveMap,
          emissive: new THREE.Color('#FFBA63'),
          emissiveIntensity: 0.4,
          roughness: 0.3,
        })
      );
      this.windowMats.push(wMat);
      const win = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(1.65, 1.5, 0.28)), wMat);
      win.position.set(x, y, z);
      win.rotation.y = rotY;
      parent.add(win);

      // Soft additive volumetric sunbeam shaft streaming inside
      const shaftGeo = this.regGeo(new THREE.PlaneGeometry(1.5, 4.2));
      const shaftMat = this.regMat(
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
      shaft.position.set(x, y - 0.55, z + (rotY === 0 ? 1.5 : 0));
      if (rotY !== 0) {
        shaft.position.set(x + 1.5, y - 0.55, z);
        shaft.rotation.set(0, Math.PI / 2, -0.58);
      } else {
        shaft.rotation.set(-0.58, 0, 0);
      }
      parent.add(shaft);
      this.sunShafts.push(shaft);
    };

    // NORTH BACK WALL (z = -6, outward normal 0, -1)
    const north = new THREE.Group();
    const northMesh = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(GRID_W + T, H, T)), this.wallCache[this.currentWallStyle]);
    northMesh.position.set(0, H / 2, -GRID_H / 2 - T / 2);
    northMesh.castShadow = true;
    northMesh.receiveShadow = true;
    north.add(northMesh);
    const northCrown = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(GRID_W + T + 0.16, 0.16, T + 0.14)), crownMat);
    northCrown.position.set(0, H + 0.04, -GRID_H / 2 - T / 2);
    north.add(northCrown);
    // Windows & paintings on north wall
    addWindowAndShaft(north, -4.4, 1.65, -GRID_H / 2 - T / 2 + 0.02, 0);
    addWindowAndShaft(north, 0.2, 1.65, -GRID_H / 2 - T / 2 + 0.02, 0);
    for (let i = 0; i < 2; i++) {
      const pTex = createFramedPainting(i);
      this.disposables.push(pTex);
      const pMesh = new THREE.Mesh(
        this.regGeo(new THREE.BoxGeometry(1.05, 0.78, 0.06)),
        this.regMat(new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.48 }))
      );
      pMesh.position.set(i === 0 ? -2.1 : 2.9, 1.78, -GRID_H / 2 + 0.04);
      north.add(pMesh);
    }
    this.root.add(north);
    this.walls.push({ group: north, outwardNormal: new THREE.Vector2(0, -1), currentScale: 1, fadeMeshes: [northMesh] });

    // WEST BACK WALL (x = -7, outward normal -1, 0)
    const west = new THREE.Group();
    const westMesh = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(T, H, GRID_H + T)), this.wallCache[this.currentWallStyle]);
    westMesh.position.set(-GRID_W / 2 - T / 2, H / 2, 0);
    westMesh.castShadow = true;
    westMesh.receiveShadow = true;
    west.add(westMesh);
    const westCrown = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(T + 0.14, 0.16, GRID_H + T + 0.16)), crownMat);
    westCrown.position.set(-GRID_W / 2 - T / 2, H + 0.04, 0);
    west.add(westCrown);
    addWindowAndShaft(west, -GRID_W / 2 - T / 2 + 0.02, 1.65, -2.5, Math.PI / 2);
    addWindowAndShaft(west, -GRID_W / 2 - T / 2 + 0.02, 1.65, 2.2, Math.PI / 2);
    const pTexW = createFramedPainting(2);
    this.disposables.push(pTexW);
    const pWest = new THREE.Mesh(
      this.regGeo(new THREE.BoxGeometry(0.06, 0.78, 1.05)),
      this.regMat(new THREE.MeshStandardMaterial({ map: pTexW, roughness: 0.48 }))
    );
    pWest.position.set(-GRID_W / 2 + 0.04, 1.78, -0.1);
    west.add(pWest);
    this.root.add(west);
    this.walls.push({ group: west, outwardNormal: new THREE.Vector2(-1, 0), currentScale: 1, fadeMeshes: [westMesh] });

    // SOUTH FRONT-LEFT WALL (z = +6, outward normal 0, +1) — cutaway wall + iconic double doors & marquee awning!
    const south = new THREE.Group();
    const sLeft = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(4.0, H, T)), this.wallCache[this.currentWallStyle]);
    sLeft.position.set(-5.0, H / 2, GRID_H / 2 + T / 2);
    sLeft.castShadow = true;
    south.add(sLeft);
    const sRight = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(8.0, H, T)), this.wallCache[this.currentWallStyle]);
    sRight.position.set(3.0, H / 2, GRID_H / 2 + T / 2);
    sRight.castShadow = true;
    south.add(sRight);
    this.root.add(south);
    this.walls.push({
      group: south,
      outwardNormal: new THREE.Vector2(0, 1),
      currentScale: 0.16,
      isEntrance: true,
      fadeMeshes: [sLeft, sRight],
    });

    // Always-visible low entrance doorway frame + striped awning + glowing BISTRO marquee sign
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

    // EAST FRONT-RIGHT WALL (x = +7, outward normal +1, 0) — cutaway wall for clean kitchen viewing
    const east = new THREE.Group();
    const eastMesh = new THREE.Mesh(this.regGeo(new THREE.BoxGeometry(T, H, GRID_H + T)), this.wallCache[this.currentWallStyle]);
    eastMesh.position.set(GRID_W / 2 + T / 2, H / 2, 0);
    eastMesh.castShadow = true;
    east.add(eastMesh);
    this.root.add(east);
    this.walls.push({ group: east, outwardNormal: new THREE.Vector2(1, 0), currentScale: 0.16, fadeMeshes: [eastMesh] });
  }

  applySurfaceTheme(theme: SurfaceTheme): void {
    if (theme.floorStyle !== this.currentFloorStyle) {
      this.currentFloorStyle = theme.floorStyle;
      this.floorMat = this.floorCache[theme.floorStyle];
      this.floorMeshRef.material = this.floorMat;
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
      // Back wall if outward normal faces AWAY from camera forward (dot > 0 means facing camera? Wait:
      // camera looks ALONG cameraForwardXZ. A wall on the front side has outwardNormal pointing opposite to forwardXZ (dot < 0)!
      // Let's verify: at 45°, camForward = (-0.707, -0.707).
      // North wall outwardNormal = (0, -1) -> dot = +0.707 -> BACK WALL (keep tall!)
      // South wall outwardNormal = (0, +1) -> dot = -0.707 -> FRONT WALL (cut low!)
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
    this.marqueeMat.emissiveIntensity = 1.2 + lampFactor * 0.9;
    for (const s of this.sunShafts) {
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
    for (const d of this.disposables) d.dispose();
  }
}
