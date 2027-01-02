import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildDishSpriteBank, type DishSpriteBank } from '../art/sprites/dishSprites';
import { buildCharacterAtlas, type CharacterAtlas, type SpriteDir, type SpritePose } from '../art/sprites/spriteAtlasBuilder';
import { BistroSimulation } from '../sim/BistroSimulation';
import { FURNITURE_BY_TYPE } from '../sim/catalogs';
import { previewPlacementSynergies } from '../sim/formulas';
import {
  GRID_H,
  GRID_W,
  PLOT_BY_ID,
  canPlaceFurniture,
  findPlotAtTile,
  getFurnitureWorldCenter,
  getRotatedFootprint,
  isInsideGrid,
  tileToWorld,
  worldToTile,
} from '../sim/gridMath';
import type {
  ControlSettings,
  CustomerState,
  FurnitureType,
  GraphicsSettings,
  PlacedFurniture,
  PlotId,
  SelectedEntityInfo,
  SimEvent,
} from '../sim/types';
import { DioramaCamera } from './DioramaCamera';
import { FloatingPopupPool } from './FloatingPopupPool';
import { LightingRig } from './LightingRig';
import { ParticleSystem } from './ParticleSystem';
import { PostProcessingPipeline } from './PostProcessing';
import { DioramaBuilder } from '../scene/DioramaBuilder';
import { FurnitureFactory } from '../scene/FurnitureFactory';

export interface ProjectedBubbleData {
  id: string;
  screenX: number;
  screenY: number;
  dishId: string | null;
  reaction: 'heart' | 'star' | 'sparkle' | 'anger' | 'sweat' | null;
  patienceRatio: number | null;
  isVip: boolean;
  isMysteryCritic: boolean;
  state: CustomerState;
  label?: string;
}

export interface WorldPopupEvent {
  id: string;
  wx: number;
  wy: number;
  wz: number;
  text: string;
  tone: 'gold' | 'emerald' | 'coral' | 'ivory';
  age: number;
  screenX: number;
  screenY: number;
}

export interface EngineCallbacks {
  onSimEvent: (ev: SimEvent) => void;
  onSelectEntity: (sel: SelectedEntityInfo | null) => void;
  onSelectLockedPlot: (plotId: PlotId) => void;
  onBuildPreviewTile: (tx: number, tz: number, isDoubleTapSameTile: boolean) => void;
  onPickFurnitureForMove: (furnitureId: string) => void;
  onBuildSell: (furnitureId: string) => void;
  onQuarterChange: (turn: 0 | 1 | 2 | 3) => void;
  onOverlayFrame: (bubbles: ProjectedBubbleData[], popups: WorldPopupEvent[]) => void;
  onTickSnapshot: () => void;
  onFpsUpdate?: (fps: number, frameMs: number) => void;
}

interface BillboardSlot {
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  dishMesh: THREE.Mesh;
  geom: THREE.PlaneGeometry;
  dishGeom: THREE.PlaneGeometry;
  entityId: string;
  entityType: 'customer' | 'staff';
  wx: number;
  wz: number;
}

function makeContactShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
  g.addColorStop(0, 'rgba(18,10,8,0.52)');
  g.addColorStop(0.65, 'rgba(18,10,8,0.22)');
  g.addColorStop(1, 'rgba(18,10,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function createBuildGridOverlay(unlockedPlots: ReadonlyArray<PlotId>): THREE.LineSegments {
  const pts: number[] = [];
  const y = 0.018;
  for (const pid of unlockedPlots) {
    const plot = PLOT_BY_ID[pid];
    if (!plot) continue;
    const x0 = plot.x0 - GRID_W / 2;
    const x1 = plot.x1 - GRID_W / 2;
    const z0 = plot.z0 - GRID_H / 2;
    const z1 = plot.z1 - GRID_H / 2;
    for (let tx = plot.x0; tx <= plot.x1; tx++) {
      const x = tx - GRID_W / 2;
      pts.push(x, y, z0, x, y, z1);
    }
    for (let tz = plot.z0; tz <= plot.z1; tz++) {
      const z = tz - GRID_H / 2;
      pts.push(x0, y, z, x1, y, z);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#F5DDA4', transparent: true, opacity: 0.34 });
  const lines = new THREE.LineSegments(geo, mat);
  lines.visible = false;
  return lines;
}

export class BistroEngine {
  readonly dishBank: DishSpriteBank;
  private readonly charAtlas: CharacterAtlas;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly envRT: THREE.WebGLRenderTarget | null = null;
  private readonly camRig: DioramaCamera;
  private readonly lighting: LightingRig;
  private readonly post: PostProcessingPipeline;
  private readonly diorama: DioramaBuilder;
  private readonly furnFactory: FurnitureFactory;
  private readonly particles: ParticleSystem;
  private readonly furnGroup = new THREE.Group();
  private readonly spritesGroup = new THREE.Group();

  private readonly billboardSlots: BillboardSlot[] = [];
  private readonly spriteMat: THREE.MeshStandardMaterial;
  private readonly spriteDepthMat: THREE.MeshDepthMaterial;
  private readonly dishMat: THREE.MeshStandardMaterial;
  private readonly shadowTex: THREE.CanvasTexture;
  private readonly shadowMat: THREE.MeshBasicMaterial;
  private readonly seatedShadowMat: THREE.MeshBasicMaterial;
  private readonly shadowGeo = new THREE.PlaneGeometry(0.56, 0.4);

  // Build hover, floor grid & selection visuals
  private buildGrid: THREE.LineSegments;
  private buildGridPlotsSig = '';
  private readonly hoverTileMesh: THREE.Mesh;
  private readonly selectRing: THREE.Mesh;
  private readonly popupPool = new FloatingPopupPool();
  private readonly synergyRingGroup = new THREE.Group();
  private readonly synergyRingGeo: THREE.RingGeometry;
  private readonly synergyRingMat: THREE.MeshBasicMaterial;
  private readonly synergyRings: THREE.Mesh[] = [];
  private lastSynergyPreviewSig = '';
  private synergyPartnerTargets: Array<{ x: number; z: number; sx: number; sz: number }> = [];
  private isTitleShowcase = false;
  private ghostGroup: THREE.Group | null = null;
  private ghostKey = '';
  private ghostValid = true;
  private readonly furnMeshMap = new Map<string, { sig: string; mesh: THREE.Group }>();

  private readonly raycaster = new THREE.Raycaster();
  private readonly floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly hitVec = new THREE.Vector3();
  private readonly projVec = new THREE.Vector3();

  private buildState = {
    active: false,
    tool: 'place' as 'place' | 'move' | 'delete',
    itemType: 'table_2' as FurnitureType,
    rotation: 0 as 0 | 1 | 2 | 3,
    movingId: null as string | null,
    previewTile: null as { tx: number; tz: number } | null,
  };
  private selectedEntity: SelectedEntityInfo | null = null;
  private graphics: GraphicsSettings;
  private activePopups: WorldPopupEvent[] = [];
  private popupSeq = 1;
  private furnitureSig = '';
  private stovePositions: Array<{ x: number; z: number }> = [];

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapshotAccum = 0;
  private softwareRenderAccum = 0;
  private fpsFrameCount = 0;
  private fpsTimeAccum = 0;
  private readonly isSoftwareRenderer: boolean;
  private readonly isMobileDevice: boolean;
  private readonly isAndroidDevice: boolean;
  private disposed = false;

  // Multi-touch & mouse pan/pinch/twist-orbit tracking
  private activePointers = new Map<number, { x: number; y: number; pointerType: string }>();
  private primaryPointerId: number | null = null;
  private primaryPointerButton = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastSingleX = 0;
  private lastSingleY = 0;
  private pointerDragged = false;
  private lastPinchDist = 0;
  private lastPinchAngle = 0;
  private lastPinchMidX = 0;
  private lastPinchMidY = 0;

  private readonly container: HTMLElement;
  private readonly sim: BistroSimulation;
  private readonly callbacks: EngineCallbacks;

  constructor(
    container: HTMLElement,
    sim: BistroSimulation,
    initialGraphics: GraphicsSettings,
    initialControls: ControlSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.sim = sim;
    this.graphics = { ...initialGraphics };
    this.callbacks = callbacks;

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    this.isAndroidDevice = /Android/i.test(ua);
    this.isMobileDevice = this.isAndroidDevice || /iPhone|iPad|iPod|Mobile/i.test(ua);

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobileDevice,
      powerPreference: this.isMobileDevice ? 'default' : 'high-performance',
    });
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const stdRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
    const isSoftware = /swiftshader|llvmpipe|software|subzero/i.test(`${unmasked} ${stdRenderer}`);
    this.isSoftwareRenderer = isSoftware;

    const initialPr = this.computeEffectivePixelRatio(initialGraphics.resolutionScale);
    this.renderer.setPixelRatio(initialPr);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.isMobileDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.isAndroidDevice ? 1.14 : 1.04;
    container.appendChild(this.renderer.domElement);

    // Gracefully recover if mobile OS suspends WebGL context on tab switch
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
      },
      false
    );

    // Subtle realistic PBR environment reflections (skip PMREM on Android to prevent Adreno/Mali/Xclipse black-PBR driver bug!)
    if (!this.isAndroidDevice) {
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        const roomEnv = new RoomEnvironment();
        this.envRT = pmrem.fromScene(roomEnv, 0.04);
        roomEnv.dispose();
        pmrem.dispose();
        this.scene.environment = initialGraphics.realisticMaterials ? this.envRT.texture : null;
        this.scene.environmentIntensity = 0.24;
      } catch {
        this.envRT = null;
      }
    } else {
      this.envRT = null;
    }

    this.camRig = new DioramaCamera(w / h, (turn) => callbacks.onQuarterChange(turn));
    this.camRig.setControls(initialControls);
    this.lighting = new LightingRig(this.scene);
    if (!this.envRT) {
      this.lighting.setAmbientBoost(1.18);
    }
    this.applyShadowQuality(initialGraphics.shadowQuality);
    this.post = new PostProcessingPipeline(
      this.renderer,
      this.scene,
      this.camRig.camera,
      w,
      h,
      initialGraphics.antialiasMode,
      initialPr
    );

    this.diorama = new DioramaBuilder();
    this.scene.add(this.diorama.root);

    this.furnFactory = new FurnitureFactory();
    this.scene.add(this.furnGroup);
    this.scene.add(this.spritesGroup);

    this.charAtlas = buildCharacterAtlas();
    this.dishBank = buildDishSpriteBank();

    // Opaque alpha-tested 16-bit Octopath HD-2D billboard material (crisp pixels, exact depth sorting & real pixel shadows!)
    this.spriteMat = new THREE.MeshStandardMaterial({
      map: this.charAtlas.atlas,
      alphaTest: 0.5,
      transparent: false,
      roughness: 0.82,
      metalness: 0.02,
      emissive: '#221811',
      emissiveIntensity: 0.10,
      side: THREE.DoubleSide,
    });
    this.spriteDepthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.charAtlas.atlas,
      alphaTest: 0.5,
    });
    this.dishMat = new THREE.MeshStandardMaterial({
      map: this.dishBank.atlas,
      alphaTest: 0.5,
      transparent: false,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
    this.shadowTex = makeContactShadowTex();
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    this.seatedShadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.24,
    });

    // Pre-allocate 64 pooled character billboards (well-proportioned to 1-tile furniture, feet flush at y=0!)
    for (let i = 0; i < 64; i++) {
      const geom = new THREE.PlaneGeometry(0.96, 1.14);
      geom.translate(0, 0.57, 0);
      const mesh = new THREE.Mesh(geom, this.spriteMat);
      mesh.customDepthMaterial = this.spriteDepthMat;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      this.spritesGroup.add(mesh);

      const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.01;
      shadow.visible = false;
      this.spritesGroup.add(shadow);

      const dishGeom = new THREE.PlaneGeometry(0.42, 0.42);
      const dishMesh = new THREE.Mesh(dishGeom, this.dishMat);
      dishMesh.visible = false;
      this.spritesGroup.add(dishMesh);

      this.billboardSlots.push({
        mesh,
        shadow,
        dishMesh,
        geom,
        dishGeom,
        entityId: '',
        entityType: 'customer',
        wx: 0,
        wz: 0,
      });
    }

    // Build Floor Grid, Hover Tile & Selection Ring
    this.buildGridPlotsSig = [...this.sim.unlockedPlots].sort().join(',');
    this.buildGrid = createBuildGridOverlay(this.sim.unlockedPlots);
    this.scene.add(this.buildGrid);

    this.hoverTileMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: '#F5DDA4', transparent: true, opacity: 0.3, depthWrite: false })
    );
    this.hoverTileMesh.rotation.x = -Math.PI / 2;
    this.hoverTileMesh.position.y = 0.025;
    this.hoverTileMesh.visible = false;
    this.scene.add(this.hoverTileMesh);

    this.selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 24),
      new THREE.MeshBasicMaterial({ color: '#F5D378', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.selectRing.rotation.x = -Math.PI / 2;
    this.selectRing.position.y = 0.03;
    this.selectRing.visible = false;
    this.scene.add(this.selectRing);

    // Pre-allocate 10 pooled golden synergy highlight rings (excluded from per-furniture disposeGroup!)
    this.synergyRingGeo = new THREE.RingGeometry(0.46, 0.58, 28);
    this.synergyRingGeo.rotateX(-Math.PI / 2);
    this.synergyRingMat = new THREE.MeshBasicMaterial({
      color: '#FFD563',
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.synergyRingGroup.name = 'synergy_ring_pool';
    for (let i = 0; i < 10; i++) {
      const ring = new THREE.Mesh(this.synergyRingGeo, this.synergyRingMat);
      ring.position.y = 0.036;
      ring.renderOrder = 12;
      ring.visible = false;
      this.synergyRingGroup.add(ring);
      this.synergyRings.push(ring);
    }
    this.scene.add(this.synergyRingGroup);
    this.scene.add(this.popupPool.group);

    this.particles = new ParticleSystem(this.scene);

    this.syncFurniture();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  getDishDataUrl(dishId: string): string | undefined {
    return this.dishBank.dataUrls[dishId];
  }

  private computeEffectivePixelRatio(resolutionScale: number): number {
    const baseDpr = this.isSoftwareRenderer
      ? 1.0
      : Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.5 : 2.0);
    const maxCap = this.isSoftwareRenderer ? 1.5 : this.isMobileDevice ? 1.75 : 3.0;
    return THREE.MathUtils.clamp(baseDpr * resolutionScale, 0.5, maxCap);
  }

  private applyShadowQuality(q: GraphicsSettings['shadowQuality']): void {
    const effective =
      (this.isSoftwareRenderer || this.isMobileDevice) && (q === 'high' || q === 'ultra') ? 'medium' : q;
    this.lighting.setShadowQuality(effective);
  }

  setGraphicsSettings(settings: GraphicsSettings): void {
    const prevScale = this.graphics.resolutionScale;
    const prevAa = this.graphics.antialiasMode;
    this.graphics = { ...settings };

    this.applyShadowQuality(settings.shadowQuality);

    if (this.envRT) {
      this.scene.environment = settings.realisticMaterials ? this.envRT.texture : null;
      this.scene.environmentIntensity = settings.realisticMaterials ? 0.24 : 0;
    }

    if (Math.abs(settings.resolutionScale - prevScale) > 0.005) {
      const pr = this.computeEffectivePixelRatio(settings.resolutionScale);
      this.renderer.setPixelRatio(pr);
      this.post.setPixelRatio(pr);
    }

    if (settings.antialiasMode !== prevAa) {
      this.post.setAntialiasMode(settings.antialiasMode);
    }

    if (this.camRig.quarterTurn !== settings.cameraQuarterTurn) {
      this.camRig.setQuarterTurn(settings.cameraQuarterTurn);
    }
  }

  setControlSettings(controls: ControlSettings): void {
    this.camRig.setControls(controls);
  }

  setTitleShowcaseMode(active: boolean): void {
    this.isTitleShowcase = active;
    if (active) this.popupPool.clear();
    this.camRig.setShowcaseMode(active);
  }

  rotateCamera(delta: 1 | -1): void {
    this.camRig.rotateQuarter(delta);
  }

  resetCamera(): void {
    this.camRig.resetView();
  }

  focusOn(wx: number, wz: number): void {
    this.camRig.focusOn(wx, wz);
  }

  setBuildState(
    active: boolean,
    tool: 'place' | 'move' | 'delete',
    itemType: FurnitureType,
    rotation: 0 | 1 | 2 | 3,
    movingId: string | null,
    previewTile: { tx: number; tz: number } | null
  ): void {
    this.buildState.active = active;
    this.buildState.tool = tool;
    this.buildState.itemType = itemType;
    this.buildState.rotation = rotation;
    this.buildState.movingId = movingId;
    this.buildState.previewTile = previewTile;
    this.buildGrid.visible = active;

    // Hide original furniture mesh while it is picked up in Move mode so the preview ghost is crystal clear
    for (const child of this.furnGroup.children) {
      const fid = child.userData?.furnitureId as string | undefined;
      child.visible = !(active && tool === 'move' && movingId && fid === movingId);
    }

    if (!active) {
      this.hoverTileMesh.visible = false;
      this.clearGhost();
    } else {
      this.updateGhost();
    }
  }

  setSelectedEntity(sel: SelectedEntityInfo | null): void {
    this.selectedEntity = sel;
  }

  setKeyboardPan(code: string, down: boolean): void {
    this.camRig.setKey(code, down);
  }

  forceRebuildFurniture(): void {
    this.furnitureSig = '';
    this.syncFurniture();
  }

  private hideSynergyRings(): void {
    for (const r of this.synergyRings) r.visible = false;
  }

  private clearGhost(): void {
    if (this.ghostGroup) {
      this.scene.remove(this.ghostGroup);
      this.furnFactory.disposeGroup(this.ghostGroup);
      this.ghostGroup = null;
      this.ghostKey = '';
    }
    this.lastSynergyPreviewSig = '';
    this.synergyPartnerTargets = [];
    this.hideSynergyRings();
  }

  private updateGhost(): void {
    if (
      !this.buildState.active ||
      this.buildState.tool === 'delete' ||
      (this.buildState.tool === 'move' && !this.buildState.movingId) ||
      !this.buildState.previewTile
    ) {
      this.clearGhost();
      this.hoverTileMesh.visible = false;
      return;
    }
    const { tx, tz } = this.buildState.previewTile;
    if (!isInsideGrid(tx, tz, this.sim.unlockedPlots)) {
      this.clearGhost();
      this.hoverTileMesh.visible = false;
      return;
    }

    const activeType =
      this.buildState.tool === 'move' && this.buildState.movingId
        ? this.sim.furniture.find((f) => f.id === this.buildState.movingId)?.type ?? this.buildState.itemType
        : this.buildState.itemType;
    const def = FURNITURE_BY_TYPE[activeType];
    if (!def) return;

    const valid = canPlaceFurniture(
      this.sim.furniture,
      activeType,
      def.width,
      def.depth,
      tx,
      tz,
      this.buildState.rotation,
      this.buildState.movingId ?? undefined,
      this.sim.unlockedPlots
    ).valid;

    // Only rebuild ghost geometry when furniture type/size changes; validity toggles swap shared materials in-place (zero GPU allocs!)
    const key = `${activeType}:${def.width}x${def.depth}`;
    if (key !== this.ghostKey) {
      this.clearGhost();
      const g = this.furnFactory.buildGhostMesh(activeType, valid, def.width, def.depth);
      this.ghostGroup = g;
      this.ghostKey = key;
      this.ghostValid = valid;
      this.scene.add(g);
    } else if (this.ghostGroup && valid !== this.ghostValid) {
      this.ghostValid = valid;
      this.furnFactory.setGhostValid(this.ghostGroup, valid);
    }

    const fp = getRotatedFootprint(def.width, def.depth, this.buildState.rotation);
    const center = getFurnitureWorldCenter({
      tileX: tx,
      tileZ: tz,
      width: def.width,
      depth: def.depth,
      rotation: this.buildState.rotation,
    });
    if (this.ghostGroup) {
      this.ghostGroup.position.set(center.x, 0, center.z);
      this.ghostGroup.rotation.y = this.buildState.rotation * (Math.PI / 2);
      // Gentle forward bobbing animation on the 3D front-facing direction arrow
      const arrow = this.ghostGroup.getObjectByName('front_direction_arrow');
      if (arrow) {
        arrow.position.z = Math.sin(this.elapsed * 5.2) * 0.08;
      }
    }
    this.hoverTileMesh.scale.set(fp.w, fp.d, 1);
    this.hoverTileMesh.position.set(center.x, 0.025, center.z);
    (this.hoverTileMesh.material as THREE.MeshBasicMaterial).color.set(valid ? '#38D97A' : '#F0564A');
    this.hoverTileMesh.visible = true;

    // Cached spatial synergy preview highlight rings (recomputed ONLY when tile/item/rot/layout changes)
    if (!valid) {
      this.hideSynergyRings();
      return;
    }
    const previewSig = `${tx}|${tz}|${activeType}|${this.buildState.rotation}|${this.buildState.movingId ?? ''}|${this.furnitureSig}`;
    if (previewSig !== this.lastSynergyPreviewSig) {
      this.lastSynergyPreviewSig = previewSig;
      const candidate: PlacedFurniture = {
        id: '__preview__',
        type: activeType,
        tileX: tx,
        tileZ: tz,
        rotation: this.buildState.rotation,
        width: def.width,
        depth: def.depth,
        seats: def.seats,
        occupiedByPartyId: null,
        isDirty: false,
        durability: 100,
        luxury: def.luxury,
        trendiness: def.trendiness,
        atmosphere: def.atmosphere,
        auraRadius: def.auraRadius,
        burnerSlots: def.burnerSlots,
        cost: def.cost,
      };
      const res = previewPlacementSynergies(
        this.sim.furniture,
        candidate,
        this.buildState.movingId ?? undefined,
        this.sim.unlockedPlots
      );
      this.synergyPartnerTargets = res.partnerFurnitureIds
        .map((id) => this.sim.furniture.find((f) => f.id === id))
        .filter((f): f is PlacedFurniture => Boolean(f))
        .slice(0, this.synergyRings.length)
        .map((f) => {
          const fc = getFurnitureWorldCenter(f);
          const ffp = getRotatedFootprint(f.width, f.depth, f.rotation);
          return {
            x: fc.x,
            z: fc.z,
            sx: Math.max(1.0, ffp.w * 0.95),
            sz: Math.max(1.0, ffp.d * 0.95),
          };
        });
    }
    const pulse = 1 + Math.sin(this.elapsed * 5.2) * 0.06;
    for (let i = 0; i < this.synergyRings.length; i++) {
      const ring = this.synergyRings[i];
      const tgt = this.synergyPartnerTargets[i];
      if (!tgt) {
        ring.visible = false;
      } else {
        ring.position.set(tgt.x, 0.036, tgt.z);
        ring.scale.set(tgt.sx * pulse, 1, tgt.sz * pulse);
        ring.visible = true;
      }
    }
  }

  private syncFurniture(): void {
    const cloth = this.sim.surfaces.tableclothStyle;
    const plotsSig = [...this.sim.unlockedPlots].sort().join(',');
    const sig =
      this.sim.scenarioId +
      '|' +
      plotsSig +
      '|' +
      this.sim.kitchenPlotId +
      '|' +
      cloth +
      '|' +
      this.sim.surfaces.floorStyle +
      '|' +
      this.sim.surfaces.wallStyle +
      '|' +
      this.sim.furniture.map((f) => `${f.id}:${f.tileX},${f.tileZ},${f.rotation},${f.isDirty ? 1 : 0}`).join(';');
    if (sig === this.furnitureSig) return;
    this.furnitureSig = sig;

    this.diorama.syncUnlockedPlots(this.sim.unlockedPlots, this.sim.kitchenPlotId);
    this.diorama.syncScenarioTheme(this.sim.scenarioId);
    if (plotsSig !== this.buildGridPlotsSig) {
      this.buildGridPlotsSig = plotsSig;
      const wasVisible = this.buildGrid.visible;
      this.scene.remove(this.buildGrid);
      this.buildGrid.geometry.dispose();
      (this.buildGrid.material as THREE.Material).dispose();
      this.buildGrid = createBuildGridOverlay(this.sim.unlockedPlots);
      this.buildGrid.visible = wasVisible;
      this.scene.add(this.buildGrid);
    }

    this.diorama.applySurfaceTheme(this.sim.surfaces);
    this.furnFactory.setTableclothStyle(cloth);

    // Incremental diffing: ONLY rebuild furniture items that were added/moved/rotated/dirtied,
    // and cleanly dispose transient GPU buffers of removed/replaced items (eliminates mobile OOM crashes!)
    const aliveIds = new Set<string>();
    this.stovePositions = [];

    for (const item of this.sim.furniture) {
      aliveIds.add(item.id);
      const itemSig = `${item.type}:${item.tileX},${item.tileZ},${item.rotation},${item.isDirty ? 1 : 0}:${cloth}`;
      const existing = this.furnMeshMap.get(item.id);

      let mesh: THREE.Group;
      if (existing && existing.sig === itemSig) {
        mesh = existing.mesh;
      } else {
        if (existing) {
          this.furnGroup.remove(existing.mesh);
          this.furnFactory.disposeGroup(existing.mesh);
        }
        mesh = this.furnFactory.buildMesh(item);
        mesh.userData.furnitureId = item.id;
        this.furnGroup.add(mesh);
        this.furnMeshMap.set(item.id, { sig: itemSig, mesh });
      }

      mesh.visible = !(
        this.buildState.active &&
        this.buildState.tool === 'move' &&
        this.buildState.movingId === item.id
      );

      if (item.type === 'kitchen_stove' || item.type === 'kitchen_oven' || item.type === 'table_teppan_4') {
        const c = getFurnitureWorldCenter(item);
        this.stovePositions.push({ x: c.x, z: c.z });
      }
    }

    for (const [id, entry] of this.furnMeshMap) {
      if (!aliveIds.has(id)) {
        this.furnGroup.remove(entry.mesh);
        this.furnFactory.disposeGroup(entry.mesh);
        this.furnMeshMap.delete(id);
      }
    }
  }

  private setPlaneUv(geom: THREE.PlaneGeometry, u0: number, v0: number, du: number, dv: number, flipX: boolean): void {
    const uv = geom.attributes.uv as THREE.BufferAttribute;
    const left = flipX ? u0 + du : u0;
    const right = flipX ? u0 : u0 + du;
    // PlaneGeometry vertex order: 0=TL, 1=TR, 2=BL, 3=BR
    uv.setXY(0, left, v0 + dv);
    uv.setXY(1, right, v0 + dv);
    uv.setXY(2, left, v0);
    uv.setXY(3, right, v0);
    uv.needsUpdate = true;
  }

  private syncCharactersAndOverlays(): void {
    const camYaw = this.camRig.getAzimuth();
    const fwd = this.camRig.forwardXZ;
    const right = this.camRig.rightXZ;
    const walkCycle: SpritePose[] = ['walk1', 'idle', 'walk2', 'idle'];

    let slotIdx = 0;
    const bubbles: ProjectedBubbleData[] = [];
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    const placeSlot = (
      entityId: string,
      entityType: 'customer' | 'staff',
      spriteKey: string,
      wx: number,
      wz: number,
      faceX: number,
      faceZ: number,
      pose: SpritePose,
      dishId: string | null,
      sitting: boolean,
      seatY?: number,
      dishY?: number,
      seatStyle?: 'chair' | 'stool' | 'tatami' | 'booth'
    ) => {
      if (slotIdx >= this.billboardSlots.length) return;
      const slot = this.billboardSlots[slotIdx++];
      slot.entityId = entityId;
      slot.entityType = entityType;
      slot.wx = wx;
      slot.wz = wz;

      const dotF = faceX * fwd.x + faceZ * fwd.z;
      const dotR = faceX * right.x + faceZ * right.z;
      const dir: SpriteDir = dotF > 0.25 ? 'back' : 'front';
      const flipX = dotR < -0.1;

      const uv = this.charAtlas.getUv(spriteKey, dir, pose);
      this.setPlaneUv(slot.geom, uv.u0, uv.v0, uv.du, uv.dv, flipX);

      // Anti-slice nudge for seated billboards so chair backrests / counter rims never bisect sprites across all 4 quarter-turns!
      let drawX = wx;
      let drawZ = wz;
      if (sitting) {
        if (dotF < 0) {
          drawX -= fwd.x * 0.05;
          drawZ -= fwd.z * 0.05;
        } else {
          drawX += faceX * 0.05;
          drawZ += faceZ * 0.05;
        }
      }

      // Keep crisp 16-bit sprites upright, well-grounded on the floor when standing, and aligned to cushion/stool/chair when seated!
      const stepLift = pose === 'walk1' || pose === 'walk2' || pose === 'carry2' ? 0.015 : 0;
      const baseY = sitting ? (seatY ?? 0.14) : stepLift;
      slot.mesh.position.set(drawX, baseY, drawZ);
      slot.mesh.rotation.set(-0.2, camYaw, 0, 'YXZ');
      slot.mesh.visible = true;

      if (!sitting) {
        slot.shadow.material = this.shadowMat;
        slot.shadow.scale.set(1, 1, 1);
        slot.shadow.position.set(wx, 0.012, wz);
        slot.shadow.visible = true;
      } else if (seatStyle === 'tatami') {
        slot.shadow.material = this.seatedShadowMat;
        slot.shadow.scale.set(0.62, 0.62, 1);
        slot.shadow.position.set(wx, 0.23, wz);
        slot.shadow.visible = true;
      } else {
        slot.shadow.visible = false;
      }

      if (dishId && this.dishBank.uvs[dishId]) {
        const duv = this.dishBank.uvs[dishId];
        this.setPlaneUv(slot.dishGeom, duv.u0, duv.v0, duv.du, duv.dv, false);
        slot.dishMesh.position.set(
          wx + (sitting ? faceX * 0.36 : right.x * (flipX ? -0.34 : 0.34)),
          sitting ? (dishY ?? 0.84) : 0.78 + stepLift,
          wz + (sitting ? faceZ * 0.36 : right.z * (flipX ? -0.34 : 0.34))
        );
        slot.dishMesh.rotation.set(-0.2, camYaw, 0, 'YXZ');
        slot.dishMesh.visible = true;
      } else {
        slot.dishMesh.visible = false;
      }
    };

    // Render Staff with authentic Octopath 4-step walk, idle breathing, carry & pan-toss frames
    for (let si = 0; si < this.sim.staff.length; si++) {
      const s = this.sim.staff[si];
      if (!s.hired) continue;
      const t = this.elapsed + si * 0.37;
      const idleBreath: SpritePose = Math.floor(t * 1.6) % 2 === 0 ? 'idle' : 'idle2';
      const walkPose: SpritePose = walkCycle[Math.floor(t * 6.4) % 4];
      const carryPose: SpritePose = Math.floor(t * 5.4) % 2 === 0 ? 'carry' : 'carry2';
      const cookPose: SpritePose = Math.floor(t * 4.4) % 2 === 0 ? 'cook' : 'cook2';

      let pose: SpritePose = idleBreath;
      if (s.state === 'WALKING') {
        pose = s.carryDishId ? carryPose : walkPose;
      } else if (s.state === 'COOKING') {
        pose = cookPose;
      } else if (s.carryDishId) {
        pose = 'carry';
      } else if (s.state !== 'IDLE' && s.role === 'chef') {
        pose = cookPose;
      }
      placeSlot(s.id, 'staff', s.spriteVariant, s.x, s.z, s.facing.x, s.facing.z, pose, s.carryDishId, false);
    }

    // Render Customers & Project Expressive Emoji Speech Bubbles
    for (let pi = 0; pi < this.sim.customers.length; pi++) {
      const party = this.sim.customers[pi];
      for (let mi = 0; mi < party.members.length; mi++) {
        const m = party.members[mi];
        const t = this.elapsed + pi * 0.43 + mi * 0.29;
        const moving =
          party.state === 'PASS_BY' ||
          party.state === 'APPROACH_DOOR' ||
          party.state === 'WALK_TO_SEAT' ||
          party.state === 'GO_TO_REGISTER' ||
          party.state === 'USE_RESTROOM' ||
          party.state === 'LEAVING' ||
          party.state === 'LEAVE_ANGRY';
        const idleBreath: SpritePose = Math.floor(t * 1.45) % 2 === 0 ? 'idle' : 'idle2';
        const walkPose: SpritePose = walkCycle[Math.floor(t * 6.2) % 4];
        const eatingToggle = Math.floor(t * 2.4) % 2 === 0;
        const pose: SpritePose = m.isSitting
          ? m.isEating && eatingToggle
            ? 'eat'
            : 'sit'
          : moving
            ? walkPose
            : idleBreath;
        placeSlot(
          party.id,
          'customer',
          m.spriteKey,
          m.x,
          m.z,
          m.facing.x,
          m.facing.z,
          pose,
          m.isEating ? m.dishId : null,
          m.isSitting,
          m.seatY,
          m.dishY,
          m.seatStyle
        );
      }

      // Expressive Emoji Speech Bubble for all active dining / waiting / reacting parties
      const isMystery = party.mysteryOrgId !== null;
      const showBubble =
        party.state === 'WAIT_FOR_HOST' ||
        party.state === 'SEATED_DECIDING' ||
        party.state === 'WAIT_FOR_WAITER_ORDER' ||
        party.state === 'ORDERED_WAIT_FOOD' ||
        party.state === 'EATING' ||
        party.state === 'POST_MEAL_CHAT' ||
        party.state === 'USE_RESTROOM' ||
        party.state === 'WAIT_AT_REGISTER' ||
        party.state === 'PAYING' ||
        party.state === 'LEAVE_ANGRY' ||
        party.reaction !== null ||
        party.isVip ||
        isMystery;
      if (showBubble && party.state !== 'PASS_BY') {
        const anchor = party.members[0];
        this.projVec.set(anchor.x, 1.62, anchor.z).project(this.camRig.camera);
        if (this.projVec.z >= -1 && this.projVec.z <= 1) {
          const sx = (this.projVec.x * 0.5 + 0.5) * width;
          const sy = (-this.projVec.y * 0.5 + 0.5) * height;
          const showPatience =
            party.state === 'WAIT_FOR_HOST' ||
            party.state === 'WAIT_FOR_WAITER_ORDER' ||
            party.state === 'ORDERED_WAIT_FOOD' ||
            party.state === 'WAIT_AT_REGISTER';
          bubbles.push({
            id: party.id,
            screenX: sx,
            screenY: sy,
            dishId: party.bubbleDishId,
            reaction: party.reaction,
            patienceRatio: showPatience ? party.patience / Math.max(1, party.maxPatience) : null,
            isVip: party.isVip,
            isMysteryCritic: isMystery,
            state: party.state,
          });
        }
      }
    }

    for (let i = slotIdx; i < this.billboardSlots.length; i++) {
      this.billboardSlots[i].mesh.visible = false;
      this.billboardSlots[i].shadow.visible = false;
      this.billboardSlots[i].dishMesh.visible = false;
    }

    // Update pulsing Selection Ring
    if (this.selectedEntity) {
      let pos: { x: number; z: number } | null = null;
      if (this.selectedEntity.type === 'customer') {
        const p = this.sim.customers.find((c) => c.id === this.selectedEntity!.id);
        if (p) pos = { x: p.members[0].x, z: p.members[0].z };
      } else if (this.selectedEntity.type === 'staff') {
        const s = this.sim.staff.find((m) => m.id === this.selectedEntity!.id);
        if (s) pos = { x: s.x, z: s.z };
      } else {
        const f = this.sim.furniture.find((item) => item.id === this.selectedEntity!.id);
        if (f) pos = getFurnitureWorldCenter(f);
      }
      if (pos) {
        this.selectRing.position.set(pos.x, 0.032, pos.z);
        const pulse = 1 + Math.sin(this.elapsed * 5.0) * 0.08;
        this.selectRing.scale.set(pulse, pulse, 1);
        this.selectRing.visible = true;
      } else {
        this.selectRing.visible = false;
      }
    } else {
      this.selectRing.visible = false;
    }

    // Project floating popups
    for (const pop of this.activePopups) {
      this.projVec.set(pop.wx, pop.wy + pop.age * 0.65, pop.wz).project(this.camRig.camera);
      pop.screenX = (this.projVec.x * 0.5 + 0.5) * width;
      pop.screenY = (-this.projVec.y * 0.5 + 0.5) * height;
    }

    this.callbacks.onOverlayFrame(bubbles, this.activePopups);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // 1. Advance deterministic simulation
    this.sim.step(dt);

    // 2. Drain discrete simulation events -> particles, floating popups, audio
    const events = this.sim.drainEvents();
    for (const ev of events) {
      if (ev.type === 'particle_burst' && ev.x !== undefined && ev.z !== undefined && ev.burst) {
        this.particles.emitBurst(ev.x, ev.z, ev.burst);
      }
      if (ev.type === 'floating_popup' && ev.x !== undefined && ev.z !== undefined && ev.text) {
        this.activePopups.push({
          id: `pop_${this.popupSeq++}`,
          wx: ev.x,
          wy: 1.45,
          wz: ev.z,
          text: ev.text,
          tone: ev.tone ?? 'gold',
          age: 0,
          screenX: 0,
          screenY: 0,
        });
      }
      if (ev.type === 'build_change') {
        this.furnitureSig = '';
      }
      this.callbacks.onSimEvent(ev);
    }

    // 2b. Drain pooled 3D Kairosoft/cash/combo floating popups (zero GC, zero DOM churn!)
    const popups = this.sim.drainPopups();
    if (!this.isTitleShowcase) {
      for (const pop of popups) {
        this.popupPool.spawn(pop);
      }
    }
    this.popupPool.update(dt);

    // Age out legacy DOM floating popups
    for (const p of this.activePopups) p.age += dt;
    this.activePopups = this.activePopups.filter((p) => p.age < 1.85);

    // 3. Update camera, lights, cutaway walls, furniture, billboards, particles
    this.camRig.update(dt, this.activePointers.size === 0);
    this.lighting.update(this.sim.clockMinutes, this.elapsed);
    this.diorama.updateCutawayAndLights(
      this.camRig.forwardXZ,
      this.lighting.lampGlowFactor,
      this.lighting.windowEmissiveFactor,
      this.lighting.sunShaftFactor,
      dt
    );
    this.furnFactory.updateGlow(this.lighting.lampGlowFactor, this.elapsed);
    this.syncFurniture();
    this.furnFactory.animateProps(this.furnGroup, this.elapsed);
    if (this.buildState.active) this.updateGhost();

    const activeCooking = this.sim.staff.filter((s) => s.hired && s.role === 'chef' && s.state === 'COOKING').length;
    this.particles.update(dt, this.stovePositions, activeCooking);
    this.syncCharactersAndOverlays();

    // 4. Render with HDR Bloom + Tilt-Shift Grade + OutputPass
    // On software WebGL (SwiftShader/llvmpipe), cap visual redraw to ~10 FPS so UI & screenshots stay responsive.
    this.softwareRenderAccum += dt;
    if (!this.isSoftwareRenderer || this.softwareRenderAccum >= 0.1 || this.elapsed < 0.08) {
      this.softwareRenderAccum = 0;
      this.post.applySettings(this.graphics, this.lighting.bloomTarget);
      this.post.render(this.scene, this.camRig.camera);
    }

    // 5. Real-time FPS telemetry (~2.5 Hz)
    this.fpsFrameCount += 1;
    this.fpsTimeAccum += dt;
    if (this.fpsTimeAccum >= 0.4) {
      const fps = Math.round(this.fpsFrameCount / this.fpsTimeAccum);
      const frameMs = Number(((this.fpsTimeAccum / this.fpsFrameCount) * 1000).toFixed(1));
      this.fpsFrameCount = 0;
      this.fpsTimeAccum = 0;
      this.callbacks.onFpsUpdate?.(fps, frameMs);
    }

    // 6. Throttled HUD snapshot push (~5 Hz)
    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.2) {
      this.snapshotAccum = 0;
      this.callbacks.onTickSnapshot();
    }
  };

  private getNdc(clientX: number, clientY: number): THREE.Vector2 {
    const rect = this.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    );
  }

  private pickFurnitureFromRay(): ReturnType<BistroEngine['pickFurnitureAt']> {
    const visibleFurn = this.furnGroup.children.filter((c) => c.visible);
    const hits = this.raycaster.intersectObjects(visibleFurn, true);
    for (const h of hits) {
      let cur: THREE.Object3D | null = h.object;
      while (cur && cur !== this.furnGroup) {
        const fid = cur.userData?.furnitureId as string | undefined;
        if (fid) {
          const found = this.sim.furniture.find((f) => f.id === fid);
          if (found) return found;
        }
        cur = cur.parent;
      }
    }
    if (this.raycaster.ray.intersectPlane(this.floorPlane, this.hitVec)) {
      const { tx, tz } = worldToTile(this.hitVec.x, this.hitVec.z);
      return this.pickFurnitureAt(tx, tz);
    }
    return undefined;
  }

  private handleTap(clientX: number, clientY: number): void {
    const ndc = this.getNdc(clientX, clientY);
    this.raycaster.setFromCamera(ndc, this.camRig.camera);

    if (this.buildState.active) {
      if (this.buildState.tool === 'delete') {
        const hit = this.pickFurnitureFromRay();
        if (hit) this.callbacks.onBuildSell(hit.id);
        return;
      }
      if (this.buildState.tool === 'move' && !this.buildState.movingId) {
        const hit = this.pickFurnitureFromRay();
        if (hit) {
          this.callbacks.onPickFurnitureForMove(hit.id);
          return;
        }
      }
      // Place mode, OR Move mode with a selected piece already picked up -> tap tile to position preview or tap locked plot to expand!
      if (this.raycaster.ray.intersectPlane(this.floorPlane, this.hitVec)) {
        const { tx, tz } = worldToTile(this.hitVec.x, this.hitVec.z);
        if (isInsideGrid(tx, tz, this.sim.unlockedPlots)) {
          if (this.buildState.tool === 'place' || this.buildState.movingId) {
            const prev = this.buildState.previewTile;
            const isSameTile = prev !== null && prev.tx === tx && prev.tz === tz;
            this.callbacks.onBuildPreviewTile(tx, tz, isSameTile);
          }
        } else {
          const lockedPlot = findPlotAtTile(tx, tz);
          if (lockedPlot && !this.sim.unlockedPlots.includes(lockedPlot.id)) {
            this.callbacks.onSelectLockedPlot(lockedPlot.id);
          }
        }
      }
      return;
    }

    // Gameplay entity picking (check character billboards first, then 3D furniture meshes, then locked expansion plots!)
    const activeMeshes = this.billboardSlots.filter((s) => s.mesh.visible).map((s) => s.mesh);
    const hits = this.raycaster.intersectObjects(activeMeshes, false);
    if (hits.length > 0) {
      const slot = this.billboardSlots.find((s) => s.mesh === hits[0].object);
      if (slot) {
        this.callbacks.onSelectEntity({ type: slot.entityType, id: slot.entityId });
        return;
      }
    }
    const furn = this.pickFurnitureFromRay();
    if (furn) {
      this.callbacks.onSelectEntity({ type: 'furniture', id: furn.id });
      return;
    }
    // Tapping a Two Point "可擴建地塊" directly from gameplay opens the expansion tab cleanly!
    if (this.raycaster.ray.intersectPlane(this.floorPlane, this.hitVec)) {
      const { tx, tz } = worldToTile(this.hitVec.x, this.hitVec.z);
      const lockedPlot = findPlotAtTile(tx, tz);
      if (lockedPlot && !this.sim.unlockedPlots.includes(lockedPlot.id)) {
        this.callbacks.onSelectLockedPlot(lockedPlot.id);
        return;
      }
    }
    this.callbacks.onSelectEntity(null);
  }

  private resetPointers = (): void => {
    this.activePointers.clear();
    this.primaryPointerId = null;
    this.primaryPointerButton = 0;
    this.pointerDragged = false;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.resetPointers();
    }
  };

  private onPointerDown = (ev: PointerEvent): void => {
    if (ev.pointerType === 'mouse' && ev.button !== 0 && ev.button !== 1 && ev.button !== 2) return;

    // A primary touch event is guaranteed to be the first finger currently on screen;
    // purge any stale/ghost touch pointers that never fired pointerup/pointercancel.
    if (ev.pointerType === 'touch' && ev.isPrimary) {
      for (const [id, info] of this.activePointers) {
        if (info.pointerType === 'touch') {
          this.activePointers.delete(id);
        }
      }
      this.primaryPointerButton = 0;
    }

    try {
      this.renderer.domElement.setPointerCapture(ev.pointerId);
    } catch {
      // Ignore environments that do not support pointer capture
    }

    this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, pointerType: ev.pointerType });

    if (this.activePointers.size === 1) {
      this.primaryPointerId = ev.pointerId;
      this.primaryPointerButton = ev.pointerType === 'mouse' ? ev.button : 0;
      this.pointerDownX = ev.clientX;
      this.pointerDownY = ev.clientY;
      this.lastSingleX = ev.clientX;
      this.lastSingleY = ev.clientY;
      // Right or middle mouse drag never triggers a tap on release
      this.pointerDragged = ev.pointerType === 'mouse' && ev.button !== 0;
    } else if (this.activePointers.size === 2) {
      this.pointerDragged = true;
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.lastPinchAngle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      this.lastPinchMidX = (pts[0].x + pts[1].x) * 0.5;
      this.lastPinchMidY = (pts[0].y + pts[1].y) * 0.5;
    }
  };

  private onPointerMove = (ev: PointerEvent): void => {
    if (!this.activePointers.has(ev.pointerId)) return;
    this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, pointerType: ev.pointerType });

    if (this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      if (this.lastPinchDist > 6 && dist > 6) {
        this.camRig.zoomByPinchRatio(dist / this.lastPinchDist);
      }
      // Two-finger twist rotates camera smoothly (respecting ControlSettings.invertRotate!)
      let dAng = angle - this.lastPinchAngle;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      if (Math.abs(dAng) > 0.008 && Math.abs(dAng) < 0.6) {
        this.camRig.orbitByRadians(dAng);
      }
      this.camRig.panByScreenDelta(midX - this.lastPinchMidX, midY - this.lastPinchMidY);
      this.lastPinchDist = dist;
      this.lastPinchAngle = angle;
      this.lastPinchMidX = midX;
      this.lastPinchMidY = midY;
      return;
    }

    if (this.activePointers.size === 1 && ev.pointerId === this.primaryPointerId) {
      if (!this.pointerDragged) {
        const travel = Math.hypot(ev.clientX - this.pointerDownX, ev.clientY - this.pointerDownY);
        if (travel > 8) {
          this.pointerDragged = true;
        }
      }
      if (this.pointerDragged) {
        const dx = ev.clientX - this.lastSingleX;
        const dy = ev.clientY - this.lastSingleY;
        if (ev.pointerType === 'mouse' && this.primaryPointerButton === 2) {
          // Right-mouse drag orbits camera horizontally!
          this.camRig.orbitByScreenDelta(dx);
        } else {
          this.camRig.panByScreenDelta(dx, dy);
        }
      }
      this.lastSingleX = ev.clientX;
      this.lastSingleY = ev.clientY;
    }
  };

  private onPointerUp = (ev: PointerEvent): void => {
    if (!this.activePointers.has(ev.pointerId)) return;
    const shouldTap =
      ev.type === 'pointerup' &&
      !this.pointerDragged &&
      ev.pointerId === this.primaryPointerId &&
      this.activePointers.size === 1;

    this.activePointers.delete(ev.pointerId);

    if (this.activePointers.size === 1) {
      const [remId, remPos] = Array.from(this.activePointers.entries())[0];
      this.primaryPointerId = remId;
      this.primaryPointerButton = 0;
      this.lastSingleX = remPos.x;
      this.lastSingleY = remPos.y;
      this.pointerDragged = true;
    } else if (this.activePointers.size === 0) {
      this.primaryPointerId = null;
      this.primaryPointerButton = 0;
      this.pointerDragged = false;
    }

    if (shouldTap) {
      this.handleTap(ev.clientX, ev.clientY);
    }
  };

  private onContextMenu = (ev: MouseEvent): void => {
    ev.preventDefault();
  };

  private onWheel = (ev: WheelEvent): void => {
    ev.preventDefault();
    this.camRig.zoom(ev.deltaY);
  };

  private onResize = (): void => {
    const w = Math.max(320, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.camRig.resize(w, h);
    this.renderer.setSize(w, h);
    this.post.resize(w, h);
  };

  private pickFurnitureAt(tx: number, tz: number) {
    return this.sim.furniture.find((f) => {
      const fp = getRotatedFootprint(f.width, f.depth, f.rotation);
      return tx >= f.tileX && tx < f.tileX + fp.w && tz >= f.tileZ && tz < f.tileZ + fp.d;
    });
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('lostpointercapture', this.onPointerUp);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('blur', this.resetPointers);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
  }

  // Expose helper for debugging / verifying tile coords cleanly
  getWorldForTile(tx: number, tz: number) {
    return tileToWorld(tx, tz);
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('lostpointercapture', this.onPointerUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('blur', this.resetPointers);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);

    this.clearGhost();
    for (const entry of this.furnMeshMap.values()) {
      this.furnGroup.remove(entry.mesh);
      this.furnFactory.disposeGroup(entry.mesh);
    }
    this.furnMeshMap.clear();
    for (const s of this.billboardSlots) {
      s.geom.dispose();
      s.dishGeom.dispose();
    }
    this.shadowGeo.dispose();
    this.spriteMat.dispose();
    this.spriteDepthMat.dispose();
    this.dishMat.dispose();
    this.shadowMat.dispose();
    this.seatedShadowMat.dispose();
    this.shadowTex.dispose();
    this.charAtlas.atlas.dispose();
    this.dishBank.atlas.dispose();
    this.buildGrid.geometry.dispose();
    (this.buildGrid.material as THREE.Material).dispose();
    this.hoverTileMesh.geometry.dispose();
    (this.hoverTileMesh.material as THREE.Material).dispose();
    this.selectRing.geometry.dispose();
    (this.selectRing.material as THREE.Material).dispose();
    this.popupPool.dispose();
    this.synergyRingGeo.dispose();
    this.synergyRingMat.dispose();
    this.diorama.dispose();
    this.furnFactory.dispose();
    this.particles.dispose();
    this.post.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
