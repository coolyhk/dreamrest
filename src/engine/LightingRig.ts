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
    sunColor: '#FFEBD0',
    sunInt: 1.92,
    sunElev: 26,
    sunAzim: 72,
    hemiSky: '#B8D6F8',
    hemiGround: '#6E5643',
    hemiInt: 0.60,
    lampInt: 0.48,
    windowEmissive: 0.36,
    bgColor: '#354A66',
    fogColor: '#354A66',
    bloomBoost: 0.34,
  },
  {
    hour: 12.5,
    sunColor: '#FFF8EB',
    sunInt: 2.18,
    sunElev: 46,
    sunAzim: 132,
    hemiSky: '#CDE5FF',
    hemiGround: '#7F6652',
    hemiInt: 0.70,
    lampInt: 0.44,
    windowEmissive: 0.30,
    bgColor: '#3E5778',
    fogColor: '#3E5778',
    bloomBoost: 0.32,
  },
  {
    hour: 15.8,
    sunColor: '#FFE7BF',
    sunInt: 2.10,
    sunElev: 32,
    sunAzim: 192,
    hemiSky: '#C7DDF6',
    hemiGround: '#7B5F4A',
    hemiInt: 0.64,
    lampInt: 0.62,
    windowEmissive: 0.58,
    bgColor: '#3D506E',
    fogColor: '#3D506E',
    bloomBoost: 0.46,
  },
  {
    hour: 17.5,
    sunColor: '#FF9E50',
    sunInt: 2.05,
    sunElev: 18,
    sunAzim: 228,
    hemiSky: '#FFA86E',
    hemiGround: '#5C3B31',
    hemiInt: 0.56,
    lampInt: 1.65,
    windowEmissive: 1.55,
    bgColor: '#3B2A3E',
    fogColor: '#3B2A3E',
    bloomBoost: 0.68,
  },
  {
    hour: 20.0,
    sunColor: '#8CA6E0',
    sunInt: 0.80,
    sunElev: 38,
    sunAzim: 262,
    hemiSky: '#3F5588',
    hemiGround: '#4D3121',
    hemiInt: 0.46,
    lampInt: 2.65,
    windowEmissive: 2.20,
    bgColor: '#171E33',
    fogColor: '#171E33',
    bloomBoost: 0.80,
  },
  {
    hour: 23.0,
    sunColor: '#6D86C4',
    sunInt: 0.68,
    sunElev: 46,
    sunAzim: 285,
    hemiSky: '#2F406B',
    hemiGround: '#3C2519',
    hemiInt: 0.42,
    lampInt: 2.55,
    windowEmissive: 2.05,
    bgColor: '#101526',
    fogColor: '#101526',
    bloomBoost: 0.84,
  },
];

export class LightingRig {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly zoneLights: THREE.PointLight[] = [];
  readonly bgColor = new THREE.Color('#3E5778');
  readonly fog: THREE.FogExp2;

  lampGlowFactor = 0.44;
  windowEmissiveFactor = 0.30;
  sunShaftFactor = 0.2;
  bloomTarget = 0.32;

  private ambientBoost = 1.0;
  private readonly cA = new THREE.Color();
  private readonly cB = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.hemi = new THREE.HemisphereLight('#CDE5FF', '#7F6652', 0.70);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#FFF8EB', 2.18);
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

    this.fog = new THREE.FogExp2('#3E5778', 0.0145);
    scene.fog = this.fog;
    scene.background = this.bgColor;

    // Pooled bank of 6 non-shadow-casting warm amber Bistro PointLights (elevated for smooth golden pools)
    const positions: Array<[number, number, number, string, number]> = [
      [-2.0, 3.2, 5.2, '#FFC478', 11],    // Entrance / marquee awning glow
      [-3.2, 3.1, -1.5, '#FFBF73', 12],   // Dining left
      [1.2, 3.1, -1.8, '#FFC985', 12],    // Dining center-right
      [4.4, 3.1, 3.2, '#FFE4BC', 13.5],   // Kitchen gleaming show-kitchen hearth & task light
      [-5.6, 3.1, 7.6, '#FFBA70', 10.5],  // Sidewalk streetlamp left
      [3.8, 3.1, 7.6, '#FFBA70', 10.5],   // Sidewalk streetlamp right
    ];
    for (const [x, y, z, color, dist] of positions) {
      const pl = new THREE.PointLight(color, 1.0, dist, 1.5);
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
    const sunBoost = 1 + (this.ambientBoost - 1) * 0.35;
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

    // Volumetric window sunbeams peak morning (10:30-12:30) & golden hour (16:00-18:30), fading cleanly after sunset
    const morning = Math.max(0, 1 - Math.abs(hour - 11.4) / 1.8);
    const golden = Math.max(0, 1 - Math.abs(hour - 17.3) / 1.65);
    const sunsetFade = 1 - THREE.MathUtils.smoothstep(hour, 18.6, 19.25);
    this.sunShaftFactor = Math.max(morning * 0.62, golden * 1.0) * sunsetFade;

    // Gentle candle/gas-lamp flicker — warm amber pools visible all day and cozy golden at dusk/night
    this.zoneLights.forEach((pl, i) => {
      const flicker = 1 + Math.sin(elapsedSec * (2.6 + i * 0.4) + i * 1.7) * 0.04;
      const base =
        i === 3
          ? Math.max(1.05, this.lampGlowFactor * 1.28)
          : Math.max(0.46, this.lampGlowFactor * 1.18);
      pl.intensity = base * flicker * 4.5 * this.ambientBoost;
    });
  }
}
