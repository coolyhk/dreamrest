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
    sunColor: '#FFE8C8',
    sunInt: 1.55,
    sunElev: 26,
    sunAzim: 65,
    hemiSky: '#B8D6F8',
    hemiGround: '#6E5A4B',
    hemiInt: 0.72,
    lampInt: 0.25,
    windowEmissive: 0.25,
    bgColor: '#253245',
    fogColor: '#253245',
    bloomBoost: 0.35,
  },
  {
    hour: 12.5,
    sunColor: '#FFF7EC',
    sunInt: 2.05,
    sunElev: 56,
    sunAzim: 125,
    hemiSky: '#D6EBFF',
    hemiGround: '#87705B',
    hemiInt: 0.85,
    lampInt: 0.12,
    windowEmissive: 0.12,
    bgColor: '#2A394F',
    fogColor: '#2A394F',
    bloomBoost: 0.36,
  },
  {
    hour: 17.0,
    sunColor: '#FFA054',
    sunInt: 2.15,
    sunElev: 21,
    sunAzim: 215,
    hemiSky: '#FFBE88',
    hemiGround: '#593B32',
    hemiInt: 0.68,
    lampInt: 0.9,
    windowEmissive: 1.15,
    bgColor: '#362436',
    fogColor: '#362436',
    bloomBoost: 0.48,
  },
  {
    hour: 19.8,
    sunColor: '#7692D1',
    sunInt: 0.68,
    sunElev: 40,
    sunAzim: 260,
    hemiSky: '#3A4F7D',
    hemiGround: '#4A2F1F',
    hemiInt: 0.54,
    lampInt: 2.35,
    windowEmissive: 2.0,
    bgColor: '#161B2C',
    fogColor: '#161B2C',
    bloomBoost: 0.56,
  },
  {
    hour: 23.0,
    sunColor: '#5870B0',
    sunInt: 0.5,
    sunElev: 46,
    sunAzim: 285,
    hemiSky: '#263459',
    hemiGround: '#332018',
    hemiInt: 0.42,
    lampInt: 1.95,
    windowEmissive: 1.75,
    bgColor: '#0F1320',
    fogColor: '#0F1320',
    bloomBoost: 0.58,
  },
];

export class LightingRig {
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly zoneLights: THREE.PointLight[] = [];
  readonly bgColor = new THREE.Color('#2A394F');
  readonly fog: THREE.FogExp2;

  lampGlowFactor = 0.25;
  windowEmissiveFactor = 0.25;
  sunShaftFactor = 0.2;
  bloomTarget = 0.42;

  private readonly cA = new THREE.Color();
  private readonly cB = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.hemi = new THREE.HemisphereLight('#D6EBFF', '#87705B', 0.85);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#FFF7EC', 2.05);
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

    this.fog = new THREE.FogExp2('#2A394F', 0.011);
    scene.fog = this.fog;
    scene.background = this.bgColor;

    // Pooled bank of 6 non-shadow-casting warm Bistro PointLights
    const positions: Array<[number, number, number, string, number]> = [
      [-2.0, 2.5, 5.2, '#FFBC6B', 9],    // Entrance / marquee awning glow
      [-3.2, 2.4, -1.5, '#FFBA66', 10],  // Dining left
      [1.2, 2.4, -1.8, '#FFC478', 10],   // Dining center-right
      [4.4, 2.4, 3.2, '#FFA95C', 8],     // Kitchen warm stove bounce
      [-5.6, 2.9, 7.6, '#FFB35C', 9.5],  // Sidewalk streetlamp left
      [3.8, 2.9, 7.6, '#FFB35C', 9.5],   // Sidewalk streetlamp right
    ];
    for (const [x, y, z, color, dist] of positions) {
      const pl = new THREE.PointLight(color, 1.0, dist, 1.55);
      pl.position.set(x, y, z);
      scene.add(pl);
      this.zoneLights.push(pl);
    }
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
    this.sun.intensity = THREE.MathUtils.lerp(k0.sunInt, k1.sunInt, t);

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
    this.hemi.intensity = THREE.MathUtils.lerp(k0.hemiInt, k1.hemiInt, t);

    this.cA.set(k0.bgColor);
    this.cB.set(k1.bgColor);
    this.bgColor.copy(this.cA).lerp(this.cB, t);
    this.fog.color.copy(this.bgColor);

    this.lampGlowFactor = THREE.MathUtils.lerp(k0.lampInt, k1.lampInt, t);
    this.windowEmissiveFactor = THREE.MathUtils.lerp(k0.windowEmissive, k1.windowEmissive, t);
    this.bloomTarget = THREE.MathUtils.lerp(k0.bloomBoost, k1.bloomBoost, t);

    // Volumetric window sunbeams peak morning (9-11) & golden hour (15.5-18.5)
    const morning = Math.max(0, 1 - Math.abs(hour - 10.5) / 2.2);
    const golden = Math.max(0, 1 - Math.abs(hour - 16.8) / 2.0);
    this.sunShaftFactor = Math.max(morning * 0.5, golden * 0.9);

    // Gentle candle/gas-lamp flicker
    this.zoneLights.forEach((pl, i) => {
      const flicker = 1 + Math.sin(elapsedSec * (2.6 + i * 0.4) + i * 1.7) * 0.045;
      const base = i === 3 ? Math.max(0.75, this.lampGlowFactor * 1.15) : this.lampGlowFactor * 1.5;
      pl.intensity = base * flicker * 5.2;
    });
  }
}
