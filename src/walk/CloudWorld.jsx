import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { WALK_LOOK } from './terrain.js';
import { walkState } from './walkState.js';

const vert = /* glsl */ `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// A volumetric sky: view rays are marched through endless stacked cloud decks. Colours are display-space.
const frag = /* glsl */ `
varying vec3 vDir;
uniform vec3 uCam; uniform float uTime; uniform vec3 uSunDir;
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uDeep; uniform float uBands;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < OCT; i++) { s += a * noise(p); p = p * 2.02 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
float dens(vec3 p) {
  vec3 q = p * 0.0021 + vec3(uTime * 0.004, 0.0, uTime * 0.0025);
  float deck = 0.5 + 0.5 * sin(p.y * 0.0105);               // cloud decks repeat as you climb or sink
  float d = fbm(q) - (0.64 - 0.24 * deck);
  return clamp(d * 4.5, 0.0, 1.0);
}
void main() {
  vec3 rd = normalize(vDir);
  vec3 ro = uCam;
  float depthK = smoothstep(300.0, -1800.0, ro.y);          // sinking = darker, hotter, denser

  // background: the open sky between the clouds
  vec3 sky = mix(uHorizon, uZenith, pow(clamp(rd.y, 0.0, 1.0), 0.5));
  if (rd.y < 0.0) sky = mix(uHorizon, uDeep * 1.6, clamp(-rd.y * 2.2, 0.0, 1.0));
  sky = mix(sky, uDeep * 1.4, depthK * 0.65);
  float sn = max(dot(rd, uSunDir), 0.0);
  sky += uLit * (pow(sn, 40.0) * 0.55 + pow(sn, 5.0) * 0.12);
  sky = mix(sky, uLit * 2.2, smoothstep(0.9993, 0.9998, sn));  // sun disk

  float dt = 12.0;
  float t = 2.0 + hash(vec3(gl_FragCoord.xy, uTime)) * dt;   // jitter hides banding
  float trans = 1.0;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    vec3 p = ro + rd * t;
    float d = dens(p);
    if (d > 0.01) {
      float l = dens(p + uSunDir * 60.0);
      float lit = clamp(1.0 - l * 0.85, 0.0, 1.0);
      vec3 col = mix(uShade, uLit, 0.15 + 0.85 * lit);
      float band = 0.5 + 0.5 * sin(p.z * 0.0034 + p.x * 0.0006 + fbm(p * 0.0008) * 3.0);
      col = mix(col, col * vec3(1.0 - 0.25 * uBands, 1.0 - 0.42 * uBands, 1.0 - 0.6 * uBands), band * uBands);
      col = mix(col, uDeep * 1.2, depthK * 0.55);
      float far = 1.0 - smoothstep(900.0, 1500.0, t);
      float a = (1.0 - exp(-d * dt * 0.02)) * far;
      acc += trans * a * col;
      trans *= 1.0 - a;
      if (trans < 0.02) break;
    }
    t += dt;
    dt *= 1.09;
  }
  gl_FragColor = vec4(sky * trans + acc, 1.0);
}
`;

export default function CloudWorld({ planetId, quality }) {
  const look = WALK_LOOK[planetId].cloud;
  const camera = useThree((s) => s.camera);
  const mesh = useRef();

  const material = useMemo(() => {
    const el = THREE.MathUtils.degToRad(look.sun.elev), az = THREE.MathUtils.degToRad(look.sun.az);
    const c = (a) => new THREE.Vector3(...a);
    return new THREE.ShaderMaterial({
      defines: { STEPS: quality.tier === 'mobile' ? 16 : 28, OCT: quality.tier === 'mobile' ? 3 : 4 },
      uniforms: {
        uCam: { value: new THREE.Vector3() }, uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize() },
        uZenith: { value: c(look.zenith) }, uHorizon: { value: c(look.horizon) }, uLit: { value: c(look.lit) },
        uShade: { value: c(look.shade) }, uDeep: { value: c(look.deep) }, uBands: { value: look.bands },
      },
      vertexShader: vert, fragmentShader: frag, side: THREE.BackSide, depthWrite: false, depthTest: false,
    });
  }, [look, quality.tier]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    material.uniforms.uCam.value.set(walkState.pos.x, walkState.pos.y, walkState.pos.z);
    material.uniforms.uTime.value = clock.elapsedTime;
    if (mesh.current) mesh.current.position.copy(camera.position);
  });

  return (
    <mesh ref={mesh} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[3900, 32, 20]} />
    </mesh>
  );
}
