import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createRng } from '../textures/noise.js';
import { MW_NORMAL } from './constants.js';

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aBright;
  attribute vec2 aTw;     // x = twinkle amplitude, y = phase
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vBright;
  void main() {
    float tw = 1.0 - aTw.x * (0.5 + 0.5 * sin(uTime * (0.7 + aTw.x * 2.5) + aTw.y));
    vBright = aBright * tw;
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.9 + 0.2 * tw);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vBright;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(1.0, 0.0, d);
    core *= core;
    gl_FragColor = vec4(vColor * vBright * 1.5, core);
  }
`;

function buildStars(count) {
  const rnd = createRng(2024);
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const bright = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const tw = new Float32Array(count * 2);
  const d = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    do d.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); while (d.lengthSq() > 1 || d.lengthSq() < 0.01);
    d.normalize();
    // ~38% of stars are pulled towards the Milky Way plane for a natural density band
    if (rnd() < 0.38) d.addScaledVector(MW_NORMAL, -d.dot(MW_NORMAL) * (0.55 + 0.4 * rnd())).normalize();
    const radius = 250 + rnd() * 650;
    position.set([d.x * radius, d.y * radius, d.z * radius], i * 3);

    const b = 0.12 + Math.pow(rnd(), 5) * 0.88;
    bright[i] = b;
    size[i] = 1.0 + b * 1.8 + (b > 0.85 ? rnd() * 1.4 : 0);

    const t = rnd();
    const c = t < 0.18 ? [0.66, 0.76, 1.0] : t < 0.8 ? [1.0, 0.98, 0.95] : t < 0.93 ? [1.0, 0.9, 0.72] : [1.0, 0.76, 0.55];
    color.set(c, i * 3);
    tw[i * 2] = rnd() < 0.14 ? 0.25 + 0.45 * rnd() : 0;
    tw[i * 2 + 1] = rnd() * 6.283;
  }
  return { position, size, bright, color, tw };
}

export default function Starfield({ count }) {
  const { geometry, material } = useMemo(() => {
    const s = buildStars(count);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(s.size, 1));
    g.setAttribute('aBright', new THREE.BufferAttribute(s.bright, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(s.color, 3));
    g.setAttribute('aTw', new THREE.BufferAttribute(s.tw, 2));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry: g, material: m };
  }, [count]);

  useFrame(({ clock, gl }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={-5} />;
}
