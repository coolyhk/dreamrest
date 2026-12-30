import * as THREE from 'three';

const QUARTER_ANGLES = [
  Math.PI * 0.25,  // 45 deg: classic Bistro-2 view
  Math.PI * 0.75,  // 135 deg
  Math.PI * 1.25,  // 225 deg
  Math.PI * 1.75,  // 315 deg
];

const PITCH_RAD = THREE.MathUtils.degToRad(36);

export class DioramaCamera {
  readonly camera: THREE.PerspectiveCamera;
  target = new THREE.Vector3(-0.3, 0.2, 0.8);
  private desiredTarget = new THREE.Vector3(-0.3, 0.2, 0.8);
  distance = 24.5;
  private desiredDistance = 24.5;
  private defaultDistance = 24.5;
  quarterTurn: 0 | 1 | 2 | 3 = 0;
  private azimuth = QUARTER_ANGLES[0];
  private targetAzimuth = QUARTER_ANGLES[0];

  readonly forwardXZ = new THREE.Vector3();
  readonly rightXZ = new THREE.Vector3();

  private readonly keysDown = new Set<string>();
  private onQuarterChange?: (turn: 0 | 1 | 2 | 3) => void;

  constructor(aspect: number, onQuarterChange?: (turn: 0 | 1 | 2 | 3) => void) {
    this.camera = new THREE.PerspectiveCamera(28, Math.max(0.3, aspect), 2.0, 160.0);
    this.onQuarterChange = onQuarterChange;
    this.defaultDistance = this.computeIdealDistance(aspect);
    this.distance = this.defaultDistance;
    this.desiredDistance = this.defaultDistance;
    this.applyTransform();
  }

  private computeIdealDistance(aspect: number): number {
    // On tall portrait mobile screens (e.g. iPhone ~0.46 aspect), pull camera back so the whole bistro fits nicely!
    if (aspect < 0.75) {
      return THREE.MathUtils.clamp(22.5 / Math.max(0.45, aspect) * 0.78, 28.0, 42.0);
    }
    if (aspect < 1.1) {
      return 29.0;
    }
    return 24.5;
  }

  resize(width: number, height: number): void {
    const aspect = Math.max(0.3, width / Math.max(1, height));
    const prevWasPortrait = this.camera.aspect < 0.85;
    const nowPortrait = aspect < 0.85;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.defaultDistance = this.computeIdealDistance(aspect);
    if (prevWasPortrait !== nowPortrait) {
      this.desiredDistance = this.defaultDistance;
    }
  }

  setQuarterTurn(turn: 0 | 1 | 2 | 3): void {
    this.quarterTurn = turn;
    this.targetAzimuth = QUARTER_ANGLES[turn];
    this.onQuarterChange?.(turn);
  }

  rotateQuarter(delta: 1 | -1): void {
    const next = (((this.quarterTurn + delta) % 4) + 4) % 4 as 0 | 1 | 2 | 3;
    this.setQuarterTurn(next);
  }

  zoom(deltaWheel: number): void {
    this.desiredDistance = THREE.MathUtils.clamp(this.desiredDistance + deltaWheel * 0.016, 11.5, 58.0);
  }

  zoomByPinchRatio(scaleDelta: number): void {
    // scaleDelta > 1 means fingers spreading apart (zoom IN -> decrease distance)
    if (scaleDelta <= 0.01) return;
    this.desiredDistance = THREE.MathUtils.clamp(this.desiredDistance / scaleDelta, 11.5, 58.0);
  }

  panByScreenDelta(dxPx: number, dyPx: number): void {
    const scale = this.distance * 0.0017;
    this.desiredTarget.addScaledVector(this.rightXZ, -dxPx * scale);
    this.desiredTarget.addScaledVector(this.forwardXZ, dyPx * scale);
    this.clampTarget();
  }

  focusOn(wx: number, wz: number): void {
    this.desiredTarget.set(wx, 0.2, wz);
    this.clampTarget();
  }

  resetView(): void {
    this.desiredTarget.set(-0.3, 0.2, 0.8);
    this.desiredDistance = this.defaultDistance;
    this.setQuarterTurn(0);
  }

  setKey(code: string, down: boolean): void {
    if (down) this.keysDown.add(code);
    else this.keysDown.delete(code);
  }

  clearKeys(): void {
    this.keysDown.clear();
  }

  private clampTarget(): void {
    this.desiredTarget.x = THREE.MathUtils.clamp(this.desiredTarget.x, -9.0, 14.5);
    this.desiredTarget.z = THREE.MathUtils.clamp(this.desiredTarget.z, -13.0, 8.8);
  }

  update(dt: number, allowKeyboardPan = true): void {
    if (allowKeyboardPan && this.keysDown.size > 0) {
      const speed = 10.5 * dt;
      if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) {
        this.desiredTarget.addScaledVector(this.forwardXZ, speed);
      }
      if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) {
        this.desiredTarget.addScaledVector(this.forwardXZ, -speed);
      }
      if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) {
        this.desiredTarget.addScaledVector(this.rightXZ, -speed);
      }
      if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) {
        this.desiredTarget.addScaledVector(this.rightXZ, speed);
      }
      this.clampTarget();
    }

    const alpha = 1 - Math.exp(-9.5 * dt);
    let dAz = this.targetAzimuth - this.azimuth;
    while (dAz > Math.PI) dAz -= Math.PI * 2;
    while (dAz < -Math.PI) dAz += Math.PI * 2;
    this.azimuth += dAz * alpha;

    this.distance += (this.desiredDistance - this.distance) * alpha;
    this.target.lerp(this.desiredTarget, alpha);
    this.applyTransform();
  }

  private applyTransform(): void {
    const cosP = Math.cos(PITCH_RAD);
    const sinP = Math.sin(PITCH_RAD);
    const ox = Math.sin(this.azimuth) * cosP * this.distance;
    const oz = Math.cos(this.azimuth) * cosP * this.distance;
    const oy = sinP * this.distance;

    this.camera.position.set(this.target.x + ox, this.target.y + oy, this.target.z + oz);
    this.camera.lookAt(this.target);

    this.forwardXZ.set(-Math.sin(this.azimuth), 0, -Math.cos(this.azimuth)).normalize();
    this.rightXZ.set(Math.cos(this.azimuth), 0, -Math.sin(this.azimuth)).normalize();
  }

  getAzimuth(): number {
    return this.azimuth;
  }
}
