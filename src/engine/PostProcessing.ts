import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { TiltShiftGradeShader } from '../shaders/tiltShiftGradeShader';
import type { GraphicsSettings } from '../sim/types';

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
  private readonly isSoftware: boolean;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private tiltPass: ShaderPass | null = null;
  private renderTarget: THREE.WebGLRenderTarget | null = null;
  private failed = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number
  ) {
    this.renderer = renderer;
    let isSoftware = false;
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      const stdRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
      isSoftware = /swiftshader|llvmpipe|software|subzero/i.test(`${unmasked} ${stdRenderer}`);

      this.renderTarget = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
        type: isSoftware ? THREE.UnsignedByteType : THREE.HalfFloatType,
        samples: isSoftware ? 0 : 2,
      });
      this.composer = new EffectComposer(renderer, this.renderTarget);
      this.composer.addPass(new RenderPass(scene, camera));

      // Quarter-res bloom on software WebGL, half-res on hardware for soft Octopath glow!
      const bloomDiv = isSoftware ? 4 : 2;
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / bloomDiv)), Math.max(1, Math.floor(height / bloomDiv))),
        0.42,
        0.48,
        0.88
      );
      this.composer.addPass(this.bloomPass);

      this.tiltPass = new ShaderPass(TiltShiftGradeShader);
      this.tiltPass.uniforms.uResolution.value.set(width, height);
      this.composer.addPass(this.tiltPass);

      this.composer.addPass(new OutputPass());
    } catch {
      this.failed = true;
      this.composer = null;
    }
    this.isSoftware = isSoftware;
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const bloomDiv = this.isSoftware ? 4 : 2;
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(Math.max(1, Math.floor(w / bloomDiv)), Math.max(1, Math.floor(h / bloomDiv)));
    if (this.tiltPass) {
      this.tiltPass.uniforms.uResolution.value.set(w, h);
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

  dispose(): void {
    this.bloomPass?.dispose();
    this.renderTarget?.dispose();
    this.composer = null;
  }
}
