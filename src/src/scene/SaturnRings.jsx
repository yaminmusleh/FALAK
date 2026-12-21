import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RING_INNER, RING_OUTER } from '../textures/ringTexture.js';

const vertexShader = /* glsl */ `
  varying vec2 vLocal;
  varying vec3 vWPos;
  void main() {
    vLocal = position.xy;
    vWPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uInner;
  uniform float uOuter;
  uniform vec3 uSunDir;
  uniform vec3 uCenter;
  uniform float uPlanetR;
  uniform float uBrightness;
  varying vec2 vLocal;
  varying vec3 vWPos;
  void main() {
    float u = (length(vLocal) - uInner) / (uOuter - uInner);
    vec4 tex = texture2D(uTex, vec2(u, 0.5));
    // is the planet between this ring particle and the Sun?
    vec3 q = vWPos - uCenter;
    float tt = -dot(q, uSunDir);
    float lit = 1.0;
    if (tt > 0.0) lit = smoothstep(uPlanetR * 0.97, uPlanetR * 1.03, length(q + tt * uSunDir));
    vec3 col = tex.rgb * mix(0.05, 1.0, lit) * uBrightness;
    gl_FragColor = vec4(col, tex.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export default function SaturnRings({ radius, texture, center, sunDir }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTex: { value: texture },
          uInner: { value: RING_INNER * radius },
          uOuter: { value: RING_OUTER * radius },
          uSunDir: { value: sunDir.clone() },
          uCenter: { value: center.clone() },
          uPlanetR: { value: radius },
          uBrightness: { value: 1.2 },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        userData: { dimKey: 'uBrightness' },
      }),
    [radius, texture, center, sunDir],
  );
  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <ringGeometry args={[RING_INNER * radius, RING_OUTER * radius, 256, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
