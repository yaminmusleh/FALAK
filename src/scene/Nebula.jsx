import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { MW_NORMAL } from './constants.js';

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Colours are written directly in display space (no tone mapping) so the black stays exactly #020308.
const fragmentShader = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uMW;
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < OCT; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
    return s;
  }
  void main() {
    vec3 d = normalize(vDir);
    float plane = dot(d, uMW);
    float band = exp(-plane * plane * 10.0);
    float n1 = fbm(d * 2.4 + vec3(3.1, 1.7, 5.3));
    float n2 = fbm(d * 5.0 + vec3(-7.0, 2.0, 4.0));
    float dust = fbm(d * 9.0 + vec3(11.0, 5.0, 2.0));
    float neb = smoothstep(0.50, 0.85, n1);

    vec3 col = vec3(0.0078, 0.0118, 0.0314);                                   // #020308
    col += vec3(0.10, 0.16, 0.34) * neb * neb * 0.085;                          // deep blue gas
    col += vec3(0.28, 0.14, 0.36) * smoothstep(0.52, 0.9, n2) * neb * 0.045;    // faint violet
    col += vec3(0.50, 0.56, 0.72) * band * (0.016 + 0.05 * n1) * (1.0 - 0.75 * smoothstep(0.45, 0.78, dust)); // Milky Way with dust lanes
    col += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 255.0;                    // dither against banding
    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function Nebula({ octaves }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uMW: { value: MW_NORMAL.clone() } },
        vertexShader,
        fragmentShader,
        defines: { OCT: octaves },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
      }),
    [octaves],
  );
  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh renderOrder={-10} frustumCulled={false} raycast={() => null}>
      <sphereGeometry args={[1500, 48, 32]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
