import * as THREE from 'three';

interface Particle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: THREE.Color;
  kind: 'dust' | 'steam' | 'burst';
}

function makeSoftDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ParticleSystem {
  private readonly maxCount = 120;
  private readonly particles: Particle[] = [];
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly geom: THREE.BufferGeometry;
  private readonly points: THREE.Points;
  private readonly mat: THREE.PointsMaterial;
  private readonly tex: THREE.CanvasTexture;
  private steamTimer = 0;

  constructor(scene: THREE.Scene) {
    this.positions = new Float32Array(this.maxCount * 3);
    this.colors = new Float32Array(this.maxCount * 3);
    for (let i = 0; i < this.maxCount; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0.25,
        color: new THREE.Color('#FFF3D1'),
        kind: 'dust',
      });
      this.positions[i * 3 + 1] = -50;
    }

    // Seed 36 floating warm atmospheric dust motes
    for (let i = 0; i < 36; i++) {
      const p = this.particles[i];
      p.active = true;
      p.kind = 'dust';
      p.life = Math.random() * 6;
      p.maxLife = 6 + Math.random() * 4;
      p.x = (Math.random() - 0.5) * 13;
      p.y = 0.6 + Math.random() * 2.4;
      p.z = (Math.random() - 0.5) * 10;
      p.vx = (Math.random() - 0.5) * 0.14;
      p.vy = 0.04 + Math.random() * 0.06;
      p.vz = (Math.random() - 0.5) * 0.14;
      p.color.set('#FFE3A8');
    }

    this.geom = new THREE.BufferGeometry();
    this.geom.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geom.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.tex = makeSoftDotTexture();
    this.mat = new THREE.PointsMaterial({
      size: 0.36,
      map: this.tex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geom, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  emitSteam(x: number, y: number, z: number): void {
    const slot = this.particles.find((p, idx) => idx >= 36 && !p.active);
    if (!slot) return;
    slot.active = true;
    slot.kind = 'steam';
    slot.life = 0;
    slot.maxLife = 1.6 + Math.random() * 0.7;
    slot.x = x + (Math.random() - 0.5) * 0.35;
    slot.y = y;
    slot.z = z + (Math.random() - 0.5) * 0.35;
    slot.vx = (Math.random() - 0.5) * 0.18;
    slot.vy = 0.65 + Math.random() * 0.25;
    slot.vz = (Math.random() - 0.5) * 0.18;
    slot.color.set('#EBE2D5');
  }

  emitBurst(x: number, z: number, kind: 'star' | 'heart' | 'coin' | 'anger'): void {
    const colorHex =
      kind === 'heart' ? '#FF758F' : kind === 'anger' ? '#FF4D4D' : kind === 'coin' ? '#F5D56B' : '#FFE899';
    let spawned = 0;
    for (let i = 36; i < this.maxCount && spawned < 8; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.kind = 'burst';
      p.life = 0;
      p.maxLife = 0.75 + Math.random() * 0.45;
      p.x = x;
      p.y = 1.25;
      p.z = z;
      const ang = (spawned / 8) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 0.9;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.4 + Math.random() * 0.9;
      p.vz = Math.sin(ang) * spd;
      p.color.set(colorHex);
      spawned += 1;
    }
  }

  update(dt: number, stovePositions: Array<{ x: number; z: number }>, activeCooking: number): void {
    this.steamTimer -= dt;
    if (this.steamTimer <= 0 && stovePositions.length > 0) {
      this.steamTimer = activeCooking > 0 ? 0.18 : 0.65;
      const s = stovePositions[Math.floor(Math.random() * stovePositions.length)];
      this.emitSteam(s.x, 1.05, s.z);
    }

    for (let i = 0; i < this.maxCount; i++) {
      const p = this.particles[i];
      if (!p.active) {
        this.positions[i * 3 + 1] = -50;
        continue;
      }
      p.life += dt;
      if (p.kind === 'dust') {
        if (p.life > p.maxLife) {
          p.life = 0;
          p.x = (Math.random() - 0.5) * 13;
          p.y = 0.5 + Math.random() * 2.2;
          p.z = (Math.random() - 0.5) * 10;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt * Math.sin(p.life * 1.4);
        p.z += p.vz * dt;
        const fade = Math.sin((p.life / p.maxLife) * Math.PI) * 0.55;
        this.positions[i * 3] = p.x;
        this.positions[i * 3 + 1] = p.y;
        this.positions[i * 3 + 2] = p.z;
        this.colors[i * 3] = p.color.r * fade;
        this.colors[i * 3 + 1] = p.color.g * fade;
        this.colors[i * 3 + 2] = p.color.b * fade;
      } else {
        if (p.life >= p.maxLife) {
          p.active = false;
          this.positions[i * 3 + 1] = -50;
          continue;
        }
        const ratio = p.life / p.maxLife;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.kind === 'burst') p.vy -= 2.8 * dt;
        const fade = (1 - ratio) * (p.kind === 'steam' ? 0.38 : 1.0);
        this.positions[i * 3] = p.x;
        this.positions[i * 3 + 1] = p.y;
        this.positions[i * 3 + 2] = p.z;
        this.colors[i * 3] = p.color.r * fade;
        this.colors[i * 3 + 1] = p.color.g * fade;
        this.colors[i * 3 + 2] = p.color.b * fade;
      }
    }

    (this.geom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geom.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.geom.dispose();
    this.mat.dispose();
    this.tex.dispose();
  }
}
