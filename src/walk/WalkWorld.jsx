import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Starfield from '../scene/Starfield.jsx';
import { WALK_LOOK, terrainGLSL } from './terrain.js';
import CloudWorld from './CloudWorld.jsx';
import { walkState } from './walkState.js';

const toVec3 = (a) => new THREE.Vector3(...a);

function sunDirection(look) {
  const el = THREE.MathUtils.degToRad(look.sun.elev), az = THREE.MathUtils.degToRad(look.sun.az);
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
}

// ---- shared lighting / fog (display-space colours, soft tone curve)
const LIGHT_GLSL = /* glsl */ `
uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunI; uniform vec3 uAmbient;
uniform vec3 uFogColor; uniform float uFogDensity; uniform vec3 uCam;
vec3 shade(vec3 albedo, vec3 n, vec3 wpos) {
  float ndl = max(dot(n, uSunDir), 0.0);
  vec3 c = albedo * (uAmbient * (0.55 + 0.45 * n.y) + uSunColor * uSunI * ndl);
  c = 1.0 - exp(-c * 1.35);
  float d = length(wpos - uCam);
  float fog = 1.0 - exp(-pow(d * uFogDensity, 1.6));
  return mix(c, uFogColor, clamp(fog, 0.0, 1.0));
}
`;

const TERRAIN_VERT = (planetId) => /* glsl */ `
${terrainGLSL(planetId)}
uniform vec2 uCenter;
varying vec3 vW; varying vec3 vN; varying float vH;
void main() {
  vec2 xz = position.xz + uCenter;
  float h = terrainH(xz);
  float e = max(1.2, 0.02 * length(position.xz));
  vN = normalize(vec3(terrainH(xz - vec2(e, 0.0)) - terrainH(xz + vec2(e, 0.0)), 2.0 * e, terrainH(xz - vec2(0.0, e)) - terrainH(xz + vec2(0.0, e))));
  vW = vec3(xz.x, h, xz.y);
  vH = h;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}
`;

const TERRAIN_FRAG = /* glsl */ `
${LIGHT_GLSL}
uniform vec3 uColA; uniform vec3 uColB; uniform vec3 uRock;
varying vec3 vW; varying vec3 vN; varying float vH;
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5453);
  float c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5453);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float dn(vec2 p) { return 0.55 * n2(p) + 0.3 * n2(p * 2.3 + 7.0) + 0.15 * n2(p * 5.1 + 3.0); }
void main() {
  vec3 n = normalize(vN);
  float dist = length(vW - uCam);
  // fine surface relief from high-frequency noise, fading with distance
  vec2 q = vW.xz * 0.9;
  float dd = 0.25, fade = 1.0 - smoothstep(30.0, 150.0, dist);
  vec3 g = vec3(dn(q - vec2(dd, 0.0)) - dn(q + vec2(dd, 0.0)), 0.0, dn(q - vec2(0.0, dd)) - dn(q + vec2(0.0, dd)));
  n = normalize(n + g * 0.9 * fade);
  float slope = 1.0 - clamp(n.y, 0.0, 1.0);
  float blotch = smoothstep(0.35, 0.65, dn(vW.xz * 0.004));
  float grain = dn(vW.xz * 0.35);
  vec3 albedo = mix(uColA, uColB, clamp(blotch * 0.8 + grain * 0.35, 0.0, 1.0));
  albedo = mix(albedo, uRock, smoothstep(0.12, 0.38, slope));
  albedo *= 0.82 + 0.36 * dn(vW.xz * 2.7);
  gl_FragColor = vec4(shade(albedo, n, vW), 1.0);
}
`;

const SKY_VERT = /* glsl */ `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uBelow; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunSize; uniform float uGlow;
void main() {
  vec3 d = normalize(vDir);
  vec3 col = mix(uHorizon, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.55));
  if (d.y < 0.0) col = mix(uHorizon, uBelow, clamp(-d.y * 4.0, 0.0, 1.0));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSunColor * uGlow * (pow(s, 48.0) * 0.45 + pow(s, 6.0) * 0.1);
  float disk = smoothstep(cos(uSunSize), cos(uSunSize * 0.8), dot(d, uSunDir));
  col = mix(col, uSunColor * 2.5, disk);
  gl_FragColor = vec4(col, 1.0);
}
`;

const ROCK_VERT = (planetId) => /* glsl */ `
${terrainGLSL(planetId)}
attribute vec4 aInst; // x,z = tile position, y = scale, w = random
uniform vec3 uPlayer; varying vec3 vW;
const float L = 240.0;
void main() {
  vec2 b = aInst.xz; // tile position (x, z)
  vec2 w = b + floor((uPlayer.xz - b) / L + 0.5) * L;
  float dist = length(w - uPlayer.xz);
  float s = aInst.y * (1.0 - smoothstep(85.0, 115.0, dist));
  float a = aInst.w * 6.2831853; float ca = cos(a), sa = sin(a);
  vec3 p = position * s * vec3(1.0, 0.65, 1.0);
  p = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);
  vW = vec3(w.x, terrainH(w) + 0.15 * s, w.y) + p;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}
`;
const ROCK_FRAG = /* glsl */ `
${LIGHT_GLSL}
uniform vec3 uRock; varying vec3 vW;
void main() {
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  float v = 0.75 + 0.5 * fract(sin(dot(floor(vW.xz * 0.5), vec2(12.9, 78.2))) * 43758.5);
  gl_FragColor = vec4(shade(uRock * v * 1.6, n, vW), 1.0);
}
`;

function polarGrid(rings, sectors, maxR, power) {
  const pos = new Float32Array((rings + 1) * sectors * 3);
  for (let i = 0; i <= rings; i++) {
    const r = maxR * Math.pow(i / rings, power);
    for (let j = 0; j < sectors; j++) {
      const a = (j / sectors) * Math.PI * 2;
      const o = (i * sectors + j) * 3;
      pos[o] = Math.cos(a) * r; pos[o + 1] = 0; pos[o + 2] = Math.sin(a) * r;
    }
  }
  const idx = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j < sectors; j++) {
    const a = i * sectors + j, b = i * sectors + ((j + 1) % sectors), c = (i + 1) * sectors + j, d = (i + 1) * sectors + ((j + 1) % sectors);
    idx.push(a, b, c, b, d, c); // counter-clockwise seen from above (+Y), so the ground faces the sky
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

export default function WalkWorld({ planetId, quality }) {
  return WALK_LOOK[planetId].cloud ? <CloudWorld planetId={planetId} quality={quality} /> : <GroundWorld planetId={planetId} quality={quality} />;
}

function GroundWorld({ planetId, quality }) {
  const look = WALK_LOOK[planetId];
  const camera = useThree((s) => s.camera);
  const skyRef = useRef();
  const starsRef = useRef();

  const shared = useMemo(() => ({
    uSunDir: { value: sunDirection(look) },
    uSunColor: { value: toVec3(look.sun.color) },
    uSunI: { value: look.sun.intensity },
    uAmbient: { value: toVec3(look.ambient) },
    uFogColor: { value: toVec3(look.fog.color) },
    uFogDensity: { value: look.fog.density },
    uCam: { value: new THREE.Vector3() },
  }), [look]);

  const terrain = useMemo(() => ({
    geo: polarGrid(quality.tier === 'mobile' ? 110 : 150, quality.tier === 'mobile' ? 160 : 256, 3200, 2.2),
    mat: new THREE.ShaderMaterial({
      uniforms: { ...shared, uCenter: { value: new THREE.Vector2() }, uColA: { value: toVec3(look.ground.a) }, uColB: { value: toVec3(look.ground.b) }, uRock: { value: toVec3(look.ground.rock) } },
      vertexShader: TERRAIN_VERT(planetId), fragmentShader: TERRAIN_FRAG, side: THREE.DoubleSide,
    }),
  }), [planetId, shared, look, quality.tier]);

  const rocks = useMemo(() => {
    const n = quality.tier === 'mobile' ? Math.round(look.rocks * 0.55) : look.rocks;
    const base = new THREE.IcosahedronGeometry(1, 0);
    const g = new THREE.InstancedBufferGeometry().copy(base);
    const inst = new Float32Array(n * 4);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < n; i++) {
      inst[i * 4] = rnd() * 240; inst[i * 4 + 1] = 0.25 + Math.pow(rnd(), 3) * 2.6; inst[i * 4 + 2] = rnd() * 240; inst[i * 4 + 3] = rnd();
    }
    g.setAttribute('aInst', new THREE.InstancedBufferAttribute(inst, 4));
    g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uPlayer: { value: new THREE.Vector3() }, uRock: { value: toVec3(look.ground.rock) } },
      vertexShader: ROCK_VERT(planetId), fragmentShader: ROCK_FRAG,
    });
    return { geo: g, mat };
  }, [planetId, shared, look, quality.tier]);

  const sky = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: toVec3(look.sky.zenith) }, uHorizon: { value: toVec3(look.sky.horizon) }, uBelow: { value: toVec3(look.sky.below) },
      uSunDir: shared.uSunDir, uSunColor: shared.uSunColor, uSunSize: { value: look.sun.size }, uGlow: { value: look.sun.glow },
    },
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false,
  }), [look, shared]);

  useEffect(() => () => { terrain.geo.dispose(); terrain.mat.dispose(); rocks.geo.dispose(); rocks.mat.dispose(); sky.dispose(); }, [terrain, rocks, sky]);

  useFrame(() => {
    const p = walkState.pos;
    terrain.mat.uniforms.uCenter.value.set(p.x, p.z);
    shared.uCam.value.copy(camera.position);
    rocks.mat.uniforms.uPlayer.value.set(p.x, p.y, p.z);
    if (skyRef.current) skyRef.current.position.copy(camera.position);
    if (starsRef.current) starsRef.current.position.copy(camera.position);
  });

  return (
    <>
      <mesh ref={skyRef} material={sky} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[3900, 32, 20]} />
      </mesh>
      {look.stars && (
        <group ref={starsRef}>
          <Starfield count={quality.tier === 'mobile' ? 3500 : 7000} />
        </group>
      )}
      <mesh geometry={terrain.geo} material={terrain.mat} frustumCulled={false} />
      <mesh geometry={rocks.geo} material={rocks.mat} frustumCulled={false} />
    </>
  );
}
