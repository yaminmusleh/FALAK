import * as THREE from 'three';
import { SUN_DIR } from './constants.js';

const vertexShader = /* glsl */ `
  varying vec3 vNormalV;
  varying vec3 vNormalW;
  varying vec3 vViewPos;
  void main() {
    vNormalV = normalize(normalMatrix * normal);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uPower;
  uniform float uEdge;
  uniform vec3 uSunDir;
  uniform float uSunInfluence;
  varying vec3 vNormalV;
  varying vec3 vNormalW;
  varying vec3 vViewPos;
  void main() {
    vec3 V = normalize(-vViewPos);
    float lit = smoothstep(-0.35, 0.7, dot(normalize(vNormalW), uSunDir));
    lit = mix(1.0, mix(0.12, 1.0, lit), uSunInfluence);
    #ifdef HALO
      // back faces of a larger shell: soft falloff from the planet's silhouette outwards
      float g = max(-dot(normalize(vNormalV), V), 0.0);
      float i = pow(smoothstep(0.0, uEdge, g), uPower);
    #else
      // front faces: classic fresnel rim
      float g = max(dot(normalize(vNormalV), V), 0.0);
      float i = pow(1.0 - g, uPower);
    #endif
    float a = clamp(i * uIntensity * lit, 0.0, 1.0);
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

export function createGlowMaterial({ color = '#ffffff', intensity = 1, power = 2, edge = 0.57, mode = 'rim', sunInfluence = 0 }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
      uPower: { value: power },
      uEdge: { value: edge },
      uSunDir: { value: SUN_DIR.clone() },
      uSunInfluence: { value: sunInfluence },
    },
    vertexShader,
    fragmentShader,
    defines: mode === 'halo' ? { HALO: '' } : {},
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: mode === 'halo' ? THREE.BackSide : THREE.FrontSide,
  });
}
