import * as THREE from 'three';

export const TiltShiftGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uFocusCenter: { value: 0.49 },
    uFocusBand: { value: 0.16 },
    uBlurMax: { value: 0.46 },
    uBlurStrength: { value: 2.2 },
    uTiltShiftEnabled: { value: 1.0 },
    uVignette: { value: 0.24 },
    uShadowTint: { value: new THREE.Color('#231C26') },
    uHighlightTint: { value: new THREE.Color('#FFE8C4') },
    uGradeMix: { value: 0.16 },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.05 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uFocusCenter;
    uniform float uFocusBand;
    uniform float uBlurMax;
    uniform float uBlurStrength;
    uniform float uTiltShiftEnabled;
    uniform float uVignette;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uGradeMix;
    uniform float uSaturation;
    uniform float uContrast;
    varying vec2 vUv;

    void main() {
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = base.rgb;

      if (uTiltShiftEnabled > 0.5 && uBlurStrength > 0.01) {
        float dist = abs(vUv.y - uFocusCenter);
        float blurAmt = smoothstep(uFocusBand, uBlurMax, dist);
        if (blurAmt > 0.005) {
          float r = blurAmt * uBlurStrength;
          vec3 acc = col * 0.20;
          // 8-tap rotated disc sample for smooth miniature bokeh
          acc += texture2D(tDiffuse, clamp(vUv + vec2( 1.0,  0.2) * texel * r, 0.0, 1.0)).rgb * 0.10;
          acc += texture2D(tDiffuse, clamp(vUv + vec2(-1.0, -0.2) * texel * r, 0.0, 1.0)).rgb * 0.10;
          acc += texture2D(tDiffuse, clamp(vUv + vec2( 0.2,  1.0) * texel * r, 0.0, 1.0)).rgb * 0.10;
          acc += texture2D(tDiffuse, clamp(vUv + vec2(-0.2, -1.0) * texel * r, 0.0, 1.0)).rgb * 0.10;
          acc += texture2D(tDiffuse, clamp(vUv + vec2( 1.4,  1.1) * texel * r, 0.0, 1.0)).rgb * 0.10;
          acc += texture2D(tDiffuse, clamp(vUv + vec2(-1.4,  1.1) * texel * r, 0.0, 1.0)).rgb * 0.10;
          acc += texture2D(tDiffuse, clamp(vUv + vec2( 1.4, -1.1) * texel * r, 0.0, 1.0)).rgb * 0.10;
          acc += texture2D(tDiffuse, clamp(vUv + vec2(-1.4, -1.1) * texel * r, 0.0, 1.0)).rgb * 0.10;
          col = acc;
        }
      }

      // Gentle filmic split-tone color grade (cool twilight shadows / warm amber highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 graded = mix(col * mix(vec3(1.0), uShadowTint * 2.2, 0.28), col * uHighlightTint, smoothstep(0.25, 0.95, luma));
      col = mix(col, graded, uGradeMix);

      // Contrast & saturation polish
      col = (col - 0.5) * uContrast + 0.5;
      float luma2 = dot(max(col, vec3(0.0)), vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma2), col, uSaturation);

      // Warm bistro vignette
      vec2 vDist = (vUv - 0.5) * vec2(1.18, 1.08);
      float vig = 1.0 - smoothstep(0.45, 0.98, dot(vDist, vDist)) * uVignette;
      col *= vig;

      gl_FragColor = vec4(max(col, vec3(0.0)), base.a);
    }
  `,
};
