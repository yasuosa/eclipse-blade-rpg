import { Filter, GlProgram, UniformGroup } from 'pixi.js';

const VERTEX_GLSL = `
in vec2 aPosition;
out vec2 vTextureCoord;
out vec2 vScreenUv;
out vec2 vUvScale;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

vec4 filterVertexPosition(void) {
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  return vec4(position, 0.0, 1.0);
}

void main(void) {
  gl_Position = filterVertexPosition();
  vScreenUv = aPosition;
  vUvScale = uOutputFrame.zw * uInputSize.zw;
  vTextureCoord = aPosition * vUvScale;
}
`;

const FRAGMENT_GLSL = `
in vec2 vTextureCoord;
in vec2 vScreenUv;
in vec2 vUvScale;

out vec4 finalColor;

uniform sampler2D uTexture;
uniform float uTime;
uniform float uShock;
uniform float uChroma;
uniform float uWitch;
uniform float uRage;
uniform vec2 uCenter;
uniform float uAspect;

void main(void) {
  vec2 uv = vScreenUv;
  vec2 delta = uv - uCenter;
  vec2 aspectDelta = vec2(delta.x * uAspect, delta.y);
  float dist = length(aspectDelta);

  // 1. Expanding radial shockwave refraction ring (Awakening / Stagger Break / Witch Trigger)
  vec2 warpedUv = uv;
  float ringGlow = 0.0;
  if (uShock > 0.005) {
    float radius = (1.0 - uShock) * 0.92;
    float band = 0.095;
    float diff = dist - radius;
    float wave = exp(-(diff * diff) / (band * band * 0.42));
    vec2 dir = dist > 0.0001 ? normalize(aspectDelta) : vec2(0.0);
    dir.x /= max(uAspect, 0.5);
    float disp = sin(diff * 42.0) * wave * uShock * 0.026;
    warpedUv += dir * disp;
    ringGlow = wave * uShock * 0.34;
  }

  // 2. Dynamic RGB chromatic aberration (Hits / Crits / Shockwave / Witch Time)
  float caAmt = uChroma * 0.011 + ringGlow * 0.014 + uWitch * 0.0045;
  vec2 caDir = dist > 0.0001 ? normalize(delta) : vec2(1.0, 0.0);
  vec2 uvR = clamp(warpedUv + caDir * caAmt, vec2(0.001), vec2(0.999)) * vUvScale;
  vec2 uvG = clamp(warpedUv, vec2(0.001), vec2(0.999)) * vUvScale;
  vec2 uvB = clamp(warpedUv - caDir * caAmt, vec2(0.001), vec2(0.999)) * vUvScale;

  vec4 cG = texture(uTexture, uvG);
  float r = texture(uTexture, uvR).r;
  float b = texture(uTexture, uvB).b;
  vec3 rgb = vec3(r, cG.g, b);

  // Add subtle cyan-white shockwave rim highlight
  rgb += vec3(0.42, 0.85, 1.0) * ringGlow * 0.65;

  // 3. Witch Time (Perfect Dodge): cool indigo-violet crystalline slow-mo tint & edge glow
  if (uWitch > 0.005) {
    float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
    vec3 witchTint = mix(vec3(luma * 0.85), rgb, 0.62) * vec3(0.86, 0.92, 1.24);
    float edge = smoothstep(0.32, 0.92, length((uv - 0.5) * vec2(1.15, 1.0)));
    witchTint += vec3(0.30, 0.16, 0.72) * edge * 0.42;
    rgb = mix(rgb, witchTint, uWitch * 0.88);
  }

  // 4. Boss Phase II Rage Crimson Pulsing Vignette
  if (uRage > 0.005) {
    float pulse = 0.65 + 0.35 * sin(uTime * 5.2);
    float vig = smoothstep(0.38, 0.96, length((uv - 0.5) * vec2(1.1, 1.0)));
    rgb = mix(rgb, rgb * vec3(1.18, 0.72, 0.78) + vec3(0.36, 0.02, 0.08), vig * uRage * pulse * 0.58);
  }

  finalColor = vec4(rgb, cG.a);
}
`;

export interface EclipseShaderParams {
  shock: number;
  chroma: number;
  witch: number;
  rage: number;
  cx: number;
  cy: number;
  aspect: number;
}

export class EclipseShaderFilter extends Filter {
  private uniformGroup: UniformGroup;

  constructor() {
    const eclipseUniforms = new UniformGroup({
      uTime: { value: 0, type: 'f32' },
      uShock: { value: 0, type: 'f32' },
      uChroma: { value: 0, type: 'f32' },
      uWitch: { value: 0, type: 'f32' },
      uRage: { value: 0, type: 'f32' },
      uCenter: { value: new Float32Array([0.5, 0.5]), type: 'vec2<f32>' },
      uAspect: { value: 1.6, type: 'f32' },
    });

    const glProgram = GlProgram.from({
      vertex: VERTEX_GLSL,
      fragment: FRAGMENT_GLSL,
      name: 'eclipse-blade-post-fx',
    });

    super({
      glProgram,
      resources: {
        eclipseUniforms,
      },
      antialias: 'off',
      resolution: 1,
    });

    this.uniformGroup = eclipseUniforms;
  }

  setState(time: number, p: EclipseShaderParams): void {
    const u = this.uniformGroup.uniforms;
    u.uTime = time;
    u.uShock = p.shock;
    u.uChroma = p.chroma;
    u.uWitch = p.witch;
    u.uRage = p.rage;
    const c = u.uCenter as Float32Array;
    c[0] = p.cx;
    c[1] = p.cy;
    u.uAspect = p.aspect;
    this.uniformGroup.update();
  }

  isActive(p: Pick<EclipseShaderParams, 'shock' | 'chroma' | 'witch' | 'rage'>): boolean {
    return p.shock > 0.006 || p.chroma > 0.006 || p.witch > 0.006 || p.rage > 0.006;
  }
}
