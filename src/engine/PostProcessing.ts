import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { TiltShiftGradeShader } from '../shaders/tiltShiftGradeShader';
import type { AntialiasMode, GraphicsSettings } from '../sim/types';

const GRADE_PRESETS: Record<
  GraphicsSettings['colorGrade'],
  { shadow: string; highlight: string; mix: number; sat: number; contrast: number; vig: number }
> = {
  classic_warm: {
    shadow: '#241B24',
    highlight: '#FFE6BE',
    mix: 0.18,
    sat: 1.09,
    contrast: 1.05,
    vig: 0.24,
  },
  paris_dusk: {
    shadow: '#1B1F38',
    highlight: '#FFD29E',
    mix: 0.26,
    sat: 1.12,
    contrast: 1.07,
    vig: 0.30,
  },
  tokyo_neon: {
    shadow: '#182330',
    highlight: '#FFEBD6',
    mix: 0.22,
    sat: 1.18,
    contrast: 1.08,
    vig: 0.22,
  },
  daylight: {
    shadow: '#2A333D',
    highlight: '#FFFBF2',
    mix: 0.08,
    sat: 1.03,
    contrast: 1.02,
    vig: 0.14,
  },
};

export class PostProcessingPipeline {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftware: boolean;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private tiltPass: ShaderPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private smaaPass: SMAAPass | null = null;
  private renderTarget: THREE.WebGLRenderTarget | null = null;

  private width: number;
  private height: number;
  private pixelRatio: number;
  private currentAaMode: AntialiasMode = 'msaa';
  private failed = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    initialAaMode: AntialiasMode = 'msaa',
    initialPixelRatio = 1
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.pixelRatio = Math.max(0.5, initialPixelRatio);
    this.currentAaMode = initialAaMode;

    let isSoftware = false;
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      const stdRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
      isSoftware = /swiftshader|llvmpipe|software|subzero/i.test(`${unmasked} ${stdRenderer}`);
    } catch {
      isSoftware = false;
    }
    this.isSoftware = isSoftware;
    this.rebuildComposer();
  }

  private rebuildComposer(): void {
    this.disposePasses();
    this.failed = false;

    const w = Math.max(1, this.width);
    const h = Math.max(1, this.height);
    const pr = this.pixelRatio;
    const mode = this.currentAaMode;

    try {
      const wantMsaa = mode === 'msaa' || mode === 'msaa_smaa';
      const samples = wantMsaa && !this.isSoftware ? 4 : 0;

      this.renderTarget = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr)), {
        type: this.isSoftware ? THREE.UnsignedByteType : THREE.HalfFloatType,
        samples,
      });

      this.composer = new EffectComposer(this.renderer, this.renderTarget);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      // Quarter-res bloom on software WebGL, half-res on hardware for soft Octopath glow!
      const bloomDiv = this.isSoftware ? 4 : 2;
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor((w * pr) / bloomDiv)), Math.max(1, Math.floor((h * pr) / bloomDiv))),
        0.38,
        0.44,
        1.08
      );
      this.composer.addPass(this.bloomPass);

      this.tiltPass = new ShaderPass(TiltShiftGradeShader);
      this.tiltPass.uniforms.uResolution.value.set(w * pr, h * pr);
      this.composer.addPass(this.tiltPass);

      this.composer.addPass(new OutputPass());

      // Post-output anti-aliasing passes
      if (mode === 'fxaa' || (mode === 'msaa' && this.isSoftware)) {
        this.fxaaPass = new ShaderPass(FXAAShader);
        this.fxaaPass.material.uniforms.resolution.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
        this.composer.addPass(this.fxaaPass);
      } else if (mode === 'msaa_smaa') {
        this.smaaPass = new SMAAPass();
        this.smaaPass.setSize(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr)));
        this.composer.addPass(this.smaaPass);
      }
    } catch {
      this.failed = true;
      this.composer = null;
    }
  }

  setAntialiasMode(mode: AntialiasMode): void {
    if (mode === this.currentAaMode) return;
    this.currentAaMode = mode;
    this.rebuildComposer();
  }

  setPixelRatio(pr: number): void {
    const clamped = Math.max(0.5, Math.min(3.0, pr));
    if (Math.abs(clamped - this.pixelRatio) < 0.01) return;
    this.pixelRatio = clamped;
    this.resize(this.width, this.height);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const w = this.width;
    const h = this.height;
    const pr = this.pixelRatio;
    const bloomDiv = this.isSoftware ? 4 : 2;

    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    this.bloomPass?.resolution.set(
      Math.max(1, Math.floor((w * pr) / bloomDiv)),
      Math.max(1, Math.floor((h * pr) / bloomDiv))
    );
    if (this.tiltPass) {
      this.tiltPass.uniforms.uResolution.value.set(w * pr, h * pr);
    }
    if (this.fxaaPass) {
      this.fxaaPass.material.uniforms.resolution.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
    }
    if (this.smaaPass) {
      this.smaaPass.setSize(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr)));
    }
  }

  applySettings(settings: GraphicsSettings, todBloomBase: number): void {
    if (this.bloomPass) {
      this.bloomPass.enabled = settings.bloomEnabled;
      this.bloomPass.strength = todBloomBase * (0.45 + settings.bloomIntensity * 0.9);
    }
    if (this.tiltPass) {
      this.tiltPass.uniforms.uTiltShiftEnabled.value = settings.tiltShiftEnabled ? 1.0 : 0.0;
      this.tiltPass.uniforms.uBlurStrength.value = 0.6 + settings.tiltShiftStrength * 2.8;
      const g = GRADE_PRESETS[settings.colorGrade];
      this.tiltPass.uniforms.uShadowTint.value.set(g.shadow);
      this.tiltPass.uniforms.uHighlightTint.value.set(g.highlight);
      this.tiltPass.uniforms.uGradeMix.value = g.mix;
      this.tiltPass.uniforms.uSaturation.value = g.sat;
      this.tiltPass.uniforms.uContrast.value = g.contrast;
      this.tiltPass.uniforms.uVignette.value = g.vig;
    }
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    if (this.composer && !this.failed) {
      this.composer.render();
    } else {
      this.renderer.render(scene, camera);
    }
  }

  private disposePasses(): void {
    this.bloomPass?.dispose();
    this.smaaPass?.dispose();
    this.renderTarget?.dispose();
    this.bloomPass = null;
    this.tiltPass = null;
    this.fxaaPass = null;
    this.smaaPass = null;
    this.renderTarget = null;
    this.composer = null;
  }

  dispose(): void {
    this.disposePasses();
  }
}
