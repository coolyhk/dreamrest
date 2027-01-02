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
    shadow: '#1E1D30',
    highlight: '#FFE2B4',
    mix: 0.22,
    sat: 1.10,
    contrast: 1.06,
    vig: 0.22,
  },
  paris_dusk: {
    shadow: '#181E38',
    highlight: '#FFCC92',
    mix: 0.28,
    sat: 1.13,
    contrast: 1.08,
    vig: 0.26,
  },
  tokyo_neon: {
    shadow: '#152236',
    highlight: '#FFE6CC',
    mix: 0.20,
    sat: 1.15,
    contrast: 1.05,
    vig: 0.20,
  },
  daylight: {
    shadow: '#243040',
    highlight: '#FFF6E4',
    mix: 0.12,
    sat: 1.05,
    contrast: 1.03,
    vig: 0.18,
  },
};

export class PostProcessingPipeline {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftware: boolean;
  private readonly isMobile: boolean;
  private readonly isAndroid: boolean;
  private readonly supportsHalfFloatRt: boolean;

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
  private useHdrTarget = false;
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

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    this.isAndroid = /Android/i.test(ua);
    this.isMobile = this.isAndroid || /iPhone|iPad|iPod|Mobile/i.test(ua);

    let isSoftware = false;
    let supportsHalfFloatRt = false;
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      const stdRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
      isSoftware = /swiftshader|llvmpipe|software|subzero/i.test(`${unmasked} ${stdRenderer}`);
      const isWebGL2 = renderer.capabilities.isWebGL2;
      const hasColorBuf = Boolean(
        gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float')
      );
      // Desktop hardware WebGL2 supports HalfFloatType reliably; mobile drivers (Android Adreno/Mali/Xclipse & iOS Metal) are far safer with UnsignedByteType + calibrated LDR bloom!
      supportsHalfFloatRt = !isSoftware && !this.isMobile && isWebGL2 && hasColorBuf;
    } catch {
      isSoftware = false;
      supportsHalfFloatRt = false;
    }
    this.isSoftware = isSoftware;
    this.supportsHalfFloatRt = supportsHalfFloatRt;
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
      // Never use multisampled offscreen render targets on mobile GPUs (causes Android blackouts / iOS bloom loss)
      const wantMsaa = mode === 'msaa' || mode === 'msaa_smaa';
      const samples = wantMsaa && !this.isSoftware && !this.isMobile ? 4 : 0;
      const useHdr = this.supportsHalfFloatRt;
      this.useHdrTarget = useHdr;

      this.renderTarget = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr)), {
        type: useHdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
        samples,
      });

      this.composer = new EffectComposer(this.renderer, this.renderTarget);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      // Calibrated selective HD-2D bloom: threshold stays above bright diffuse white tablecloths/tatami
      // (~0.72-0.80) while catching true emissives (lamps, glowing windows, stove flames, heat lamps)
      // with a lush, warm Octopath-style halation!
      const bloomDiv = this.isSoftware || this.isMobile ? 3 : 2;
      const bloomThreshold = useHdr ? 1.05 : 0.74;
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor((w * pr) / bloomDiv)), Math.max(1, Math.floor((h * pr) / bloomDiv))),
        useHdr ? 0.34 : 0.28,
        useHdr ? 0.54 : 0.48,
        bloomThreshold
      );

      // Force UnrealBloomPass internal ping-pong targets to UnsignedByteType on mobile/Android/software
      // so Adreno/Mali/Xclipse drivers never hit HalfFloat framebuffer corruption!
      if (!useHdr) {
        const bp = this.bloomPass as unknown as {
          renderTargetBright?: THREE.WebGLRenderTarget;
          renderTargetsHorizontal?: THREE.WebGLRenderTarget[];
          renderTargetsVertical?: THREE.WebGLRenderTarget[];
        };
        const allBloomTargets = [
          bp.renderTargetBright,
          ...(bp.renderTargetsHorizontal ?? []),
          ...(bp.renderTargetsVertical ?? []),
        ];
        for (const rt of allBloomTargets) {
          if (rt) {
            rt.texture.type = THREE.UnsignedByteType;
            rt.texture.needsUpdate = true;
          }
        }
      }
      this.composer.addPass(this.bloomPass);

      this.tiltPass = new ShaderPass(TiltShiftGradeShader);
      this.tiltPass.uniforms.uResolution.value.set(w * pr, h * pr);
      this.composer.addPass(this.tiltPass);

      this.composer.addPass(new OutputPass());

      // Post-output anti-aliasing passes (on mobile, gracefully use lightweight FXAA when MSAA is requested)
      if (mode === 'fxaa' || (mode === 'msaa' && (this.isSoftware || this.isMobile))) {
        this.fxaaPass = new ShaderPass(FXAAShader);
        this.fxaaPass.material.uniforms.resolution.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
        this.composer.addPass(this.fxaaPass);
      } else if (mode === 'msaa_smaa') {
        if (this.isMobile) {
          this.fxaaPass = new ShaderPass(FXAAShader);
          this.fxaaPass.material.uniforms.resolution.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
          this.composer.addPass(this.fxaaPass);
        } else {
          this.smaaPass = new SMAAPass();
          this.smaaPass.setSize(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr)));
          this.composer.addPass(this.smaaPass);
        }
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
    const bloomDiv = this.isSoftware || this.isMobile ? 3 : 2;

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
      const intensity = Math.max(0, Math.min(1, settings.bloomIntensity));
      this.bloomPass.enabled = settings.bloomEnabled && intensity > 0.005;
      this.bloomPass.threshold = this.useHdrTarget ? 1.05 : 0.74;
      this.bloomPass.radius = this.useHdrTarget ? 0.54 : 0.48;
      const platformScale = this.useHdrTarget ? 0.94 : 0.78;
      this.bloomPass.strength = todBloomBase * (0.22 + intensity * 1.15) * platformScale;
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
      try {
        this.composer.render();
      } catch {
        this.failed = true;
        this.renderer.render(scene, camera);
      }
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
