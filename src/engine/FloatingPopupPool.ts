import * as THREE from 'three';
import type { FloatingPopupEvent, FloatingPopupKind } from '../sim/types';

const POOL_SIZE = 24;
const CASH_CANVAS_SLOTS = 8;
const POPUP_DURATION = 1.15;
const POPUP_BASE_Y = 1.48;
const POPUP_RISE_Y = 0.9;
const POPUP_BASE_W = 1.35;
const POPUP_BASE_H = 0.5;
const STAGGER_WINDOW = 0.18;

const CANVAS_W = 256;
const CANVAS_H = 96;

interface PopupStyle {
  bg: string;
  border: string;
  fill: string;
  stroke: string;
  fontSize: number;
}

const POPUP_STYLES: Record<FloatingPopupKind, PopupStyle> = {
  cp: {
    bg: 'rgba(42, 26, 8, 0.88)',
    border: '#FFD466',
    fill: '#FFE27A',
    stroke: '#2b1600',
    fontSize: 48,
  },
  ap: {
    bg: 'rgba(54, 18, 36, 0.88)',
    border: '#FF8CB8',
    fill: '#FFB1D0',
    stroke: '#360b20',
    fontSize: 48,
  },
  fp: {
    bg: 'rgba(10, 40, 48, 0.88)',
    border: '#67E8F9',
    fill: '#9AF2FF',
    stroke: '#06262e',
    fontSize: 48,
  },
  combo: {
    bg: 'rgba(72, 42, 8, 0.94)',
    border: '#FFE57F',
    fill: '#FFF2A6',
    stroke: '#3a1c00',
    fontSize: 48,
  },
  cash: {
    bg: 'rgba(18, 38, 22, 0.88)',
    border: '#6BE097',
    fill: '#9AF7BD',
    stroke: '#092412',
    fontSize: 44,
  },
};

interface CashTextureSlot {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
}

interface SpriteSlot {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  kind: FloatingPopupKind;
  age: number;
  delay: number;
  wx: number;
  wz: number;
  spawnSeq: number;
  cashSlotIdx: number;
}

function drawPopupPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: PopupStyle
): void {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Measure text to size the pill tightly
  ctx.font = `900 ${style.fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const metrics = ctx.measureText(text);
  const pillW = Math.min(CANVAS_W - 8, Math.max(120, metrics.width + 44));
  const pillH = 68;
  const x0 = (CANVAS_W - pillW) * 0.5;
  const y0 = (CANVAS_H - pillH) * 0.5;
  const r = pillH * 0.5;

  // Rounded backdrop pill
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.lineTo(x0 + pillW - r, y0);
  ctx.arcTo(x0 + pillW, y0, x0 + pillW, y0 + r, r);
  ctx.arcTo(x0 + pillW, y0 + pillH, x0 + pillW - r, y0 + pillH, r);
  ctx.lineTo(x0 + r, y0 + pillH);
  ctx.arcTo(x0, y0 + pillH, x0, y0 + r, r);
  ctx.arcTo(x0, y0, x0 + r, y0, r);
  ctx.closePath();

  ctx.fillStyle = style.bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = style.border;
  ctx.stroke();

  // Crisp outlined typography
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = style.stroke;
  ctx.strokeText(text, CANVAS_W * 0.5, CANVAS_H * 0.52);
  ctx.fillStyle = style.fill;
  ctx.fillText(text, CANVAS_W * 0.5, CANVAS_H * 0.52);
}

/**
 * Zero-GC pre-allocated 3D billboard popup pool for Kairosoft live point drips,
 * synergy discovery combos, and checkout cash popups.
 */
export class FloatingPopupPool {
  readonly group = new THREE.Group();
  private readonly slots: SpriteSlot[] = [];
  private readonly staticTextures = new Map<string, THREE.CanvasTexture>();
  private readonly cashSlots: CashTextureSlot[] = [];
  private cashCursor = 0;
  private spawnCounter = 1;
  private simTime = 0;
  private lastSpawnByKind: Record<FloatingPopupKind, number> = {
    cp: -10,
    ap: -10,
    fp: -10,
    cash: -10,
    combo: -10,
  };
  private readonly hasCanvas: boolean;

  constructor() {
    this.group.name = 'floating_popup_pool';
    this.hasCanvas = typeof document !== 'undefined';

    if (this.hasCanvas) {
      this.bakeStaticTexture('+1 CP', 'cp');
      this.bakeStaticTexture('+1 AP', 'ap');
      this.bakeStaticTexture('+1 FP', 'fp');
      this.bakeStaticTexture('Combo!', 'combo');

      for (let i = 0; i < CASH_CANVAS_SLOTS; i++) {
        const canvas = document.createElement('canvas');
        canvas.width = CANVAS_W;
        canvas.height = CANVAS_H;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        this.cashSlots.push({ canvas, ctx, tex });
      }
    }

    for (let i = 0; i < POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        fog: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 30;
      sprite.scale.set(POPUP_BASE_W, POPUP_BASE_H, 1);
      this.group.add(sprite);
      this.slots.push({
        sprite,
        mat,
        active: false,
        kind: 'cash',
        age: 0,
        delay: 0,
        wx: 0,
        wz: 0,
        spawnSeq: 0,
        cashSlotIdx: -1,
      });
    }
  }

  private bakeStaticTexture(text: string, kind: FloatingPopupKind): void {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawPopupPill(ctx, text, POPUP_STYLES[kind]);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    this.staticTextures.set(text, tex);
  }

  private acquireSlot(kind: FloatingPopupKind): SpriteSlot | null {
    let activeCount = 0;
    let oldestCash: SpriteSlot | null = null;
    for (const s of this.slots) {
      if (s.active) {
        activeCount += 1;
        if (s.kind === 'cash' && (!oldestCash || s.spawnSeq < oldestCash.spawnSeq)) {
          oldestCash = s;
        }
      }
    }
    // 4x speed anti-clutter guard: drop excess low-priority cash popups when pool is busy
    if (activeCount >= 18 && kind === 'cash') return null;

    for (const s of this.slots) {
      if (!s.active) return s;
    }
    return oldestCash;
  }

  spawn(ev: FloatingPopupEvent): void {
    if (!this.hasCanvas) return;
    const slot = this.acquireSlot(ev.kind);
    if (!slot) return;

    let tex: THREE.CanvasTexture | undefined;
    let cashSlotIdx = -1;
    if (ev.kind === 'cash') {
      if (this.cashSlots.length === 0) return;
      cashSlotIdx = this.cashCursor % this.cashSlots.length;
      this.cashCursor = (this.cashCursor + 1) % this.cashSlots.length;
      const cs = this.cashSlots[cashSlotIdx];
      drawPopupPill(cs.ctx, ev.text, POPUP_STYLES.cash);
      cs.tex.needsUpdate = true;
      tex = cs.tex;
    } else {
      tex =
        this.staticTextures.get(ev.text) ??
        this.staticTextures.get(
          ev.kind === 'cp'
            ? '+1 CP'
            : ev.kind === 'ap'
              ? '+1 AP'
              : ev.kind === 'fp'
                ? '+1 FP'
                : 'Combo!'
        );
    }
    if (!tex) return;

    const sinceLast = this.simTime - this.lastSpawnByKind[ev.kind];
    const delay = sinceLast < STAGGER_WINDOW ? Math.min(0.36, STAGGER_WINDOW - sinceLast) : 0;
    this.lastSpawnByKind[ev.kind] = this.simTime + delay;

    const seq = this.spawnCounter++;
    const jitterX = ((seq % 5) - 2) * 0.08;
    slot.active = true;
    slot.kind = ev.kind;
    slot.age = -delay;
    slot.delay = delay;
    slot.wx = ev.x + jitterX;
    slot.wz = ev.z;
    slot.spawnSeq = seq;
    slot.cashSlotIdx = cashSlotIdx;
    slot.mat.map = tex;
    slot.mat.opacity = 0;
    slot.mat.needsUpdate = true;
    slot.sprite.position.set(slot.wx, POPUP_BASE_Y, slot.wz);
    slot.sprite.visible = false;
  }

  update(dt: number): void {
    this.simTime += dt;
    for (const slot of this.slots) {
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age < 0) {
        slot.sprite.visible = false;
        continue;
      }
      if (slot.age >= POPUP_DURATION) {
        slot.active = false;
        slot.sprite.visible = false;
        slot.mat.opacity = 0;
        continue;
      }

      const t = slot.age / POPUP_DURATION;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const y = POPUP_BASE_Y + easeOut * POPUP_RISE_Y;

      // Crisp pop-in scale: 0.2 -> 1.14 -> 1.0 over first 0.22s
      let popScale = 1.0;
      if (slot.age < 0.12) {
        popScale = 0.2 + (slot.age / 0.12) * 0.94;
      } else if (slot.age < 0.22) {
        popScale = 1.14 - ((slot.age - 0.12) / 0.1) * 0.14;
      }
      if (slot.kind === 'combo') popScale *= 1.18;

      const fadeRemain = POPUP_DURATION - slot.age;
      const alpha = fadeRemain < 0.32 ? Math.max(0, fadeRemain / 0.32) : 1;

      slot.sprite.visible = true;
      slot.sprite.position.set(slot.wx, y, slot.wz);
      slot.sprite.scale.set(POPUP_BASE_W * popScale, POPUP_BASE_H * popScale, 1);
      slot.mat.opacity = alpha;
    }
  }

  clear(): void {
    for (const slot of this.slots) {
      slot.active = false;
      slot.sprite.visible = false;
      slot.mat.opacity = 0;
    }
  }

  dispose(): void {
    this.clear();
    for (const slot of this.slots) {
      slot.mat.dispose();
    }
    for (const tex of this.staticTextures.values()) {
      tex.dispose();
    }
    this.staticTextures.clear();
    for (const cs of this.cashSlots) {
      cs.tex.dispose();
    }
    this.cashSlots.length = 0;
  }
}
