import * as THREE from 'three';
import { buildDishSpriteBank, type DishSpriteBank } from '../art/sprites/dishSprites';
import { buildCharacterAtlas, type CharacterAtlas, type SpriteDir, type SpritePose } from '../art/sprites/spriteAtlasBuilder';
import { BistroSimulation } from '../sim/BistroSimulation';
import { FURNITURE_BY_TYPE } from '../sim/catalogs';
import { canPlaceFurniture, getFurnitureWorldCenter, getRotatedFootprint, isInsideGrid, tileToWorld, worldToTile } from '../sim/gridMath';
import type { FurnitureType, GraphicsSettings, SelectedEntityInfo, SimEvent } from '../sim/types';
import { DioramaCamera } from './DioramaCamera';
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
  onBuildAction: (action: 'place' | 'move' | 'sell', tileX: number, tileZ: number, furnitureId?: string) => void;
  onQuarterChange: (turn: 0 | 1 | 2 | 3) => void;
  onOverlayFrame: (bubbles: ProjectedBubbleData[], popups: WorldPopupEvent[]) => void;
  onTickSnapshot: () => void;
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

export class BistroEngine {
  readonly dishBank: DishSpriteBank;
  private readonly charAtlas: CharacterAtlas;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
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
  private readonly shadowGeo = new THREE.PlaneGeometry(0.76, 0.56);

  // Build hover & selection visuals
  private readonly hoverTileMesh: THREE.Mesh;
  private readonly selectRing: THREE.Mesh;
  private ghostGroup: THREE.Group | null = null;
  private ghostKey = '';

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
    hoverTile: { tx: 6, tz: 6 },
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
  private readonly isSoftwareRenderer: boolean;
  private disposed = false;

  private isRightDragging = false;
  private lastDragX = 0;
  private lastDragY = 0;

  private readonly container: HTMLElement;
  private readonly sim: BistroSimulation;
  private readonly callbacks: EngineCallbacks;

  constructor(
    container: HTMLElement,
    sim: BistroSimulation,
    initialGraphics: GraphicsSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.sim = sim;
    this.graphics = { ...initialGraphics };
    this.callbacks = callbacks;

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const stdRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
    const isSoftware = /swiftshader|llvmpipe|software|subzero/i.test(`${unmasked} ${stdRenderer}`);
    this.isSoftwareRenderer = isSoftware;

    this.renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.camRig = new DioramaCamera(w / h, (turn) => callbacks.onQuarterChange(turn));
    this.lighting = new LightingRig(this.scene);
    if (isSoftware) this.lighting.setShadowQuality('medium');
    this.post = new PostProcessingPipeline(this.renderer, this.scene, this.camRig.camera, w, h);

    this.diorama = new DioramaBuilder();
    this.scene.add(this.diorama.root);

    this.furnFactory = new FurnitureFactory();
    this.scene.add(this.furnGroup);
    this.scene.add(this.spritesGroup);

    this.charAtlas = buildCharacterAtlas();
    this.dishBank = buildDishSpriteBank();

    // Opaque alpha-tested pixel billboard material (exact depth sorting & real pixel shadows!)
    this.spriteMat = new THREE.MeshStandardMaterial({
      map: this.charAtlas.atlas,
      alphaTest: 0.5,
      transparent: false,
      roughness: 0.88,
      metalness: 0.0,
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

    // Pre-allocate 64 pooled character billboards (zero runtime allocations!)
    for (let i = 0; i < 64; i++) {
      const geom = new THREE.PlaneGeometry(0.96, 1.24);
      geom.translate(0, 0.62, 0);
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

    // Build Hover Tile & Selection Ring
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

    this.particles = new ParticleSystem(this.scene);

    this.syncFurniture();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  getDishDataUrl(dishId: string): string | undefined {
    return this.dishBank.dataUrls[dishId];
  }

  setGraphicsSettings(settings: GraphicsSettings): void {
    this.graphics = { ...settings };
    const effectiveShadow =
      this.isSoftwareRenderer && settings.shadowQuality === 'high' ? 'medium' : settings.shadowQuality;
    this.lighting.setShadowQuality(effectiveShadow);
    if (this.camRig.quarterTurn !== settings.cameraQuarterTurn) {
      this.camRig.setQuarterTurn(settings.cameraQuarterTurn);
    }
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
    rotation: 0 | 1 | 2 | 3
  ): void {
    this.buildState.active = active;
    this.buildState.tool = tool;
    this.buildState.itemType = itemType;
    this.buildState.rotation = rotation;
    if (!active) {
      this.buildState.movingId = null;
      this.hoverTileMesh.visible = false;
      this.clearGhost();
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

  private clearGhost(): void {
    if (this.ghostGroup) {
      this.scene.remove(this.ghostGroup);
      this.ghostGroup = null;
      this.ghostKey = '';
    }
  }

  private updateGhost(): void {
    if (!this.buildState.active || this.buildState.tool === 'delete') {
      this.clearGhost();
      return;
    }
    const { tx, tz } = this.buildState.hoverTile;
    if (!isInsideGrid(tx, tz)) {
      this.clearGhost();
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
      this.buildState.movingId ?? undefined
    ).valid;

    const key = `${activeType}:${valid}`;
    if (key !== this.ghostKey) {
      this.clearGhost();
      const g = this.furnFactory.buildGhostMesh(activeType, valid);
      this.ghostGroup = g;
      this.ghostKey = key;
      this.scene.add(g);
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
    }
    this.hoverTileMesh.scale.set(fp.w, fp.d, 1);
    this.hoverTileMesh.position.set(center.x, 0.025, center.z);
    (this.hoverTileMesh.material as THREE.MeshBasicMaterial).color.set(valid ? '#38D97A' : '#F0564A');
    this.hoverTileMesh.visible = true;
  }

  private syncFurniture(): void {
    const cloth = this.sim.surfaces.tableclothStyle;
    const sig =
      cloth +
      '|' +
      this.sim.surfaces.floorStyle +
      '|' +
      this.sim.surfaces.wallStyle +
      '|' +
      this.sim.furniture.map((f) => `${f.id}:${f.tileX},${f.tileZ},${f.rotation},${f.isDirty ? 1 : 0}`).join(';');
    if (sig === this.furnitureSig) return;
    this.furnitureSig = sig;

    this.diorama.applySurfaceTheme(this.sim.surfaces);
    this.furnFactory.setTableclothStyle(cloth);

    while (this.furnGroup.children.length > 0) {
      this.furnGroup.remove(this.furnGroup.children[0]);
    }
    this.stovePositions = [];
    for (const item of this.sim.furniture) {
      const m = this.furnFactory.buildMesh(item);
      this.furnGroup.add(m);
      if (item.type === 'kitchen_stove') {
        const c = getFurnitureWorldCenter(item);
        this.stovePositions.push({ x: c.x, z: c.z });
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
    const walkFrame = Math.floor(this.elapsed * 5.2) % 2 === 0 ? 'walk1' : 'walk2';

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
      sitting: boolean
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

      slot.mesh.position.set(wx, sitting ? 0.14 : 0, wz);
      slot.mesh.rotation.set(-0.2, camYaw, 0, 'YXZ');
      slot.mesh.visible = true;

      slot.shadow.position.set(wx, 0.012, wz);
      slot.shadow.visible = !sitting;

      if (dishId && this.dishBank.uvs[dishId]) {
        const duv = this.dishBank.uvs[dishId];
        this.setPlaneUv(slot.dishGeom, duv.u0, duv.v0, duv.du, duv.dv, false);
        slot.dishMesh.position.set(
          wx + (sitting ? faceX * 0.34 : right.x * (flipX ? -0.26 : 0.26)),
          sitting ? 0.86 : 0.82,
          wz + (sitting ? faceZ * 0.34 : right.z * (flipX ? -0.26 : 0.26))
        );
        slot.dishMesh.rotation.set(-0.2, camYaw, 0, 'YXZ');
        slot.dishMesh.visible = true;
      } else {
        slot.dishMesh.visible = false;
      }
    };

    // Render Staff
    for (const s of this.sim.staff) {
      if (!s.hired) continue;
      let pose: SpritePose = 'idle';
      if (s.state === 'WALKING') pose = s.carryDishId ? 'carry' : walkFrame;
      else if (s.state === 'COOKING') pose = Math.floor(this.elapsed * 4.5) % 2 === 0 ? 'cook' : 'idle';
      else if (s.carryDishId) pose = 'carry';
      placeSlot(s.id, 'staff', s.spriteVariant, s.x, s.z, s.facing.x, s.facing.z, pose, s.carryDishId, false);
    }

    // Render Customers & Project Speech Bubbles
    for (const party of this.sim.customers) {
      for (const m of party.members) {
        const moving =
          party.state === 'PASS_BY' ||
          party.state === 'APPROACH_DOOR' ||
          party.state === 'WALK_TO_SEAT' ||
          party.state === 'GO_TO_REGISTER' ||
          party.state === 'USE_RESTROOM' ||
          party.state === 'LEAVING' ||
          party.state === 'LEAVE_ANGRY';
        const pose: SpritePose = m.isSitting ? 'sit' : moving ? walkFrame : 'idle';
        placeSlot(party.id, 'customer', m.spriteKey, m.x, m.z, m.facing.x, m.facing.z, pose, m.isEating ? m.dishId : null, m.isSitting);
      }

      // Speech bubble for active dining/waiting/reacting parties
      const showBubble =
        party.state === 'WAIT_FOR_HOST' ||
        party.state === 'WAIT_FOR_WAITER_ORDER' ||
        party.state === 'ORDERED_WAIT_FOOD' ||
        party.state === 'WAIT_AT_REGISTER' ||
        party.reaction !== null ||
        party.isVip;
      if (showBubble && party.state !== 'PASS_BY') {
        const anchor = party.members[0];
        this.projVec.set(anchor.x, 1.56, anchor.z).project(this.camRig.camera);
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

    // Age out floating popups
    for (const p of this.activePopups) p.age += dt;
    this.activePopups = this.activePopups.filter((p) => p.age < 1.85);

    // 3. Update camera, lights, cutaway walls, furniture, billboards, particles
    this.camRig.update(dt, !this.isRightDragging);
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

    // 5. Throttled HUD snapshot push (~5 Hz)
    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.2) {
      this.snapshotAccum = 0;
      this.callbacks.onTickSnapshot();
    }
  };

  private updateRayFromEvent(ev: PointerEvent | WheelEvent): THREE.Vector2 {
    const rect = this.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
  }

  private onPointerMove = (ev: PointerEvent): void => {
    if (this.isRightDragging) {
      this.camRig.panByScreenDelta(ev.clientX - this.lastDragX, ev.clientY - this.lastDragY);
      this.lastDragX = ev.clientX;
      this.lastDragY = ev.clientY;
      return;
    }
    if (!this.buildState.active) return;
    const ndc = this.updateRayFromEvent(ev);
    this.raycaster.setFromCamera(ndc, this.camRig.camera);
    if (this.raycaster.ray.intersectPlane(this.floorPlane, this.hitVec)) {
      this.buildState.hoverTile = worldToTile(this.hitVec.x, this.hitVec.z);
    }
  };

  private onPointerDown = (ev: PointerEvent): void => {
    if (ev.button === 2 || ev.button === 1) {
      this.isRightDragging = true;
      this.lastDragX = ev.clientX;
      this.lastDragY = ev.clientY;
      return;
    }
    if (ev.button !== 0) return;

    const ndc = this.updateRayFromEvent(ev);
    this.raycaster.setFromCamera(ndc, this.camRig.camera);

    if (this.buildState.active) {
      if (this.raycaster.ray.intersectPlane(this.floorPlane, this.hitVec)) {
        const { tx, tz } = worldToTile(this.hitVec.x, this.hitVec.z);
        if (this.buildState.tool === 'place') {
          this.callbacks.onBuildAction('place', tx, tz);
        } else if (this.buildState.tool === 'delete') {
          const hit = this.pickFurnitureAt(tx, tz);
          if (hit) this.callbacks.onBuildAction('sell', tx, tz, hit.id);
        } else if (this.buildState.tool === 'move') {
          if (!this.buildState.movingId) {
            const hit = this.pickFurnitureAt(tx, tz);
            if (hit) {
              this.buildState.movingId = hit.id;
              this.buildState.rotation = hit.rotation;
            }
          } else {
            this.callbacks.onBuildAction('move', tx, tz, this.buildState.movingId);
            this.buildState.movingId = null;
          }
        }
      }
      return;
    }

    // Gameplay entity picking (check character billboards first, then furniture)
    const activeMeshes = this.billboardSlots.filter((s) => s.mesh.visible).map((s) => s.mesh);
    const hits = this.raycaster.intersectObjects(activeMeshes, false);
    if (hits.length > 0) {
      const slot = this.billboardSlots.find((s) => s.mesh === hits[0].object);
      if (slot) {
        this.callbacks.onSelectEntity({ type: slot.entityType, id: slot.entityId });
        return;
      }
    }
    if (this.raycaster.ray.intersectPlane(this.floorPlane, this.hitVec)) {
      const { tx, tz } = worldToTile(this.hitVec.x, this.hitVec.z);
      const furn = this.pickFurnitureAt(tx, tz);
      if (furn) {
        this.callbacks.onSelectEntity({ type: 'furniture', id: furn.id });
        return;
      }
    }
    this.callbacks.onSelectEntity(null);
  };

  private onPointerUp = (): void => {
    this.isRightDragging = false;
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
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
  }

  // Expose helper for debugging / verifying tile coords cleanly
  getWorldForTile(tx: number, tz: number) {
    return tileToWorld(tx, tz);
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);

    this.clearGhost();
    for (const s of this.billboardSlots) {
      s.geom.dispose();
      s.dishGeom.dispose();
    }
    this.shadowGeo.dispose();
    this.spriteMat.dispose();
    this.spriteDepthMat.dispose();
    this.dishMat.dispose();
    this.shadowMat.dispose();
    this.shadowTex.dispose();
    this.charAtlas.atlas.dispose();
    this.dishBank.atlas.dispose();
    this.hoverTileMesh.geometry.dispose();
    (this.hoverTileMesh.material as THREE.Material).dispose();
    this.selectRing.geometry.dispose();
    (this.selectRing.material as THREE.Material).dispose();
    this.diorama.dispose();
    this.furnFactory.dispose();
    this.particles.dispose();
    this.post.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
