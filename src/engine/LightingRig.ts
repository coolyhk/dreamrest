import * as THREE from 'three';

interface TodKeyframe {
  hour: number;
  sunColor: string;
  sunInt: number;
  sunElev: number;
  sunAzim: number;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  lampInt: number;
  windowEmissive: number;
  bgColor: string;
  fogColor: string;
  bloomBoost: number;
}

const KEYFRAMES: TodKeyframe[] = [
  {
    hour: 8,
    sunColor: '#FFF0D6',
    sunInt: 1.95,
    sunElev: 30,
    sunAzim: 65,
    hemiSky: '#CBE2FC',
    hemiGround: '#8B7664',
    hemiInt: 1.05,
    lampInt: 0.42,
    windowEmissive: 0.3,
    bgColor: '#3D5472',
    fogColor: '#3D5472',
    bloomBoost: 0.32,
  },
  {
    hour: 12.5,
    sunColor: '#FFFAF0',
    sunInt: 2.45,
    sunElev: 58,
    sunAzim: 125,
    hemiSky: '#E2F1FF',
    hemiGround: '#9E8770',
    hemiInt: 1.22,
    lampInt: 0.36,
    windowEmissive: 0.22,
    bgColor: '#486588',
    fogColor: '#486588',
    bloomBoost: 0.32,
  },
  {
    hour: 15.8,
    sunColor: '#FFF1D4',
    sunInt: 2.35,
    sunElev: 44,
    sunAzim: 175,
    hemiSky: '#DCEBFF',
    hemiGround: '#967C65',
    hemiInt: 1.12,
    lampInt: 0.48,
    windowEmissive: 0.45,
    bgColor: '#475D7D',
    fogColor: '#475D7D',
    bloomBoost: 0.38,
  },
  {
    hour: 17.8,
    sunColor: '#FFB068',
    sunInt: 2.2,
    sunElev: 22,
    sunAzim: 220,
    hemiSky: '#FFCAA0',
    hemiGround: '#755346',
    hemiInt: 0.88,
    lampInt: 1.15,
    windowEmissive: 1.15,
    bgColor: '#463447',
    fogColor: '#463447',
    bloomBoost: 0.46,
  },
  {
    hour: 20.0,
    sunColor: '#8CA6E0',
    sunInt: 0.88,
    sunElev: 40,
    sunAzim: 260,
    hemiSky: '#4E6699',
    hemiGround: '#5F412F',
    hemiInt: 0.72,
    lampInt: 2.45,
    windowEmissive: 2.0,
    bgColor: '#1E263D',
    fogColor: '#1E263D',
    bloomBoost: 0.54,
  },
  {
    hour: 23.0,
    sunColor: '#6D86C4',
    sunInt: 0.72,
    sunElev: 46,
    sunAzim: 285,
    hemiSky: '#3A4D7A',
    hemiGround: '#4A3124',
    hemiInt: 0.68,
    lampInt: 2.35,
    windowEmissive: 1.85,
    bgColor: '#151C2E',
    fogColor: '#151C2E',
    bloomBoost: 0.56,
  },
];

export class LightingRig {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly zoneLights: THREE.PointLight[] = [];
  readonly bgColor = new THREE.Color('#486588');
  readonly fog: THREE.FogExp2;

  lampGlowFactor = 0.42;
  windowEmissiveFactor = 0.3;
  sunShaftFactor = 0.2;
  bloomTarget = 0.38;

  private ambientBoost = 1.0;
  private readonly cA = new THREE.Color();
  private readonly cB = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.hemi = new THREE.HemisphereLight('#E2F1FF', '#9E8770', 1.22);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#FFFAF0', 2.45);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 48;
    const d = 14.5;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.028;
    this.sun.position.set(14, 22, 12);
    scene.add(this.sun);

    this.fog = new THREE.FogExp2('#486588', 0.0085);
    scene.fog = this.fog;
    scene.background = this.bgColor;

    // Pooled bank of 6 non-shadow-casting warm Bistro PointLights
    const positions: Array<[number, number, number, string, number]> = [
      [-2.0, 2.5, 5.2, '#FFCA80', 11],    // Entrance / marquee awning glow
      [-3.2, 2.6, -1.5, '#FFC87C', 12],   // Dining left
      [1.2, 2.6, -1.8, '#FFD08E', 12],    // Dining center-right
      [4.4, 2.6, 3.2, '#FFB86E', 10],     // Kitchen warm stove bounce
      [-5.6, 2.9, 7.6, '#FFBE6B', 10.5],  // Sidewalk streetlamp left
      [3.8, 2.9, 7.6, '#FFBE6B', 10.5],   // Sidewalk streetlamp right
    ];
    for (const [x, y, z, color, dist] of positions) {
      const pl = new THREE.PointLight(color, 1.0, dist, 1.45);
      pl.position.set(x, y, z);
      scene.add(pl);
      this.zoneLights.push(pl);
    }
  }

  /** Boosts ambient/hemisphere/interior light when PMREM IBL is skipped (e.g. Android). */
  setAmbientBoost(mult: number): void {
    this.ambientBoost = THREE.MathUtils.clamp(mult, 0.8, 2.0);
  }

  setShadowQuality(q: 'low' | 'medium' | 'high' | 'ultra'): void {
    if (q === 'low') {
      this.sun.castShadow = false;
      return;
    }
    this.sun.castShadow = true;
    const sz = q === 'ultra' ? 4096 : q === 'high' ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== sz) {
      this.sun.shadow.mapSize.set(sz, sz);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  update(clockMinutes: number, elapsedSec: number): void {
    const hour = THREE.MathUtils.clamp(clockMinutes / 60, 8, 23);
    let k0 = KEYFRAMES[0];
    let k1 = KEYFRAMES[KEYFRAMES.length - 1];
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (hour >= KEYFRAMES[i].hour && hour <= KEYFRAMES[i + 1].hour) {
        k0 = KEYFRAMES[i];
        k1 = KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, k1.hour - k0.hour);
    const t = THREE.MathUtils.smoothstep(hour, k0.hour, k0.hour + span);

    this.cA.set(k0.sunColor);
    this.cB.set(k1.sunColor);
    this.sun.color.copy(this.cA).lerp(this.cB, t);
    const sunBoost = 1 + (this.ambientBoost - 1) * 0.45;
    this.sun.intensity = THREE.MathUtils.lerp(k0.sunInt, k1.sunInt, t) * sunBoost;

    const elev = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(k0.sunElev, k1.sunElev, t));
    const azim = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(k0.sunAzim, k1.sunAzim, t));
    const r = 26;
    this.sun.position.set(
      Math.sin(azim) * Math.cos(elev) * r,
      Math.sin(elev) * r,
      Math.cos(azim) * Math.cos(elev) * r
    );

    this.cA.set(k0.hemiSky);
    this.cB.set(k1.hemiSky);
    this.hemi.color.copy(this.cA).lerp(this.cB, t);
    this.cA.set(k0.hemiGround);
    this.cB.set(k1.hemiGround);
    this.hemi.groundColor.copy(this.cA).lerp(this.cB, t);
    this.hemi.intensity = THREE.MathUtils.lerp(k0.hemiInt, k1.hemiInt, t) * this.ambientBoost;

    this.cA.set(k0.bgColor);
    this.cB.set(k1.bgColor);
    this.bgColor.copy(this.cA).lerp(this.cB, t);
    this.fog.color.copy(this.bgColor);

    this.lampGlowFactor = THREE.MathUtils.lerp(k0.lampInt, k1.lampInt, t);
    this.windowEmissiveFactor = THREE.MathUtils.lerp(k0.windowEmissive, k1.windowEmissive, t);
    this.bloomTarget = THREE.MathUtils.lerp(k0.bloomBoost, k1.bloomBoost, t);

    // Volumetric window sunbeams peak morning (9-11) & late afternoon golden hour (16.2-18.6)
    const morning = Math.max(0, 1 - Math.abs(hour - 10.5) / 2.2);
    const golden = Math.max(0, 1 - Math.abs(hour - 17.4) / 2.0);
    this.sunShaftFactor = Math.max(morning * 0.5, golden * 0.9);

    // Gentle candle/gas-lamp flicker with bright interior daytime floor
    this.zoneLights.forEach((pl, i) => {
      const flicker = 1 + Math.sin(elapsedSec * (2.6 + i * 0.4) + i * 1.7) * 0.04;
      const base =
        i === 3
          ? Math.max(0.95, this.lampGlowFactor * 1.2)
          : Math.max(0.45, this.lampGlowFactor * 1.5);
      pl.intensity = base * flicker * 5.2 * this.ambientBoost;
    });
  }
}
