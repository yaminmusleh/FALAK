import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { focusStore } from './constants.js';

/**
 * The planet's surface as a sphere that can unwrap into a flat equirectangular map.
 * One shader patch does everything: vertices morph sphere -> plane, the map is lit evenly once flat,
 * and the material under the clicked point is highlighted using the material-ID texture.
 */
export default function SurfaceSphere({ data, tex, selMat, innerRef, segments }) {
  const uniforms = useMemo(
    () => ({
      uUnwrap: { value: 0 },
      uMapSize: { value: new THREE.Vector2(2 * Math.PI * data.radius, Math.PI * data.radius) },
      uMatMap: { value: tex.mat },
      uTexel: { value: new THREE.Vector2(1 / tex.matW, 1 / tex.matH) },
      uSel: { value: -1 },
      uHL: { value: 0 },
    }),
    [data.radius], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    uniforms.uMatMap.value = tex.mat;
    uniforms.uTexel.value.set(1 / tex.matW, 1 / tex.matH);
  }, [tex.mat, tex.matW, tex.matH, uniforms]);

  const patch = useMemo(
    () => (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uUnwrap;\nuniform vec2 uMapSize;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, vec3(0.0, 0.0, 1.0), uUnwrap));')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed = mix(transformed, vec3((uv.x - 0.5) * uMapSize.x, (uv.y - 0.5) * uMapSize.y, 0.0), uUnwrap);',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `#include <common>
          uniform float uUnwrap;
          uniform sampler2D uMatMap;
          uniform vec2 uTexel;
          uniform float uSel;
          uniform float uHL;
          float matSel(vec2 p) { return 1.0 - step(0.5, abs(floor(texture2D(uMatMap, p).r * 255.0 + 0.5) - uSel)); }`,
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `#include <map_fragment>
          if (uHL > 0.001) {
            float sel = matSel(vMapUv);
            vec2 o = uTexel * 2.0;
            float ns = (matSel(vMapUv + vec2(o.x, 0.0)) + matSel(vMapUv - vec2(o.x, 0.0)) + matSel(vMapUv + vec2(0.0, o.y)) + matSel(vMapUv - vec2(0.0, o.y))) * 0.25;
            float edge = sel * (1.0 - ns) * step(0.01, 1.0 - ns);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.3, uHL * (1.0 - sel));
            diffuseColor.rgb *= mix(1.0, 1.22, uHL * sel);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.88, 1.0), uHL * edge * 0.95);
          }`,
        )
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uUnwrap * 0.55;');
    },
    [uniforms],
  );

  useFrame((_, dt) => {
    uniforms.uUnwrap.value = focusStore.u;
    const want = selMat != null && selMat >= 0 ? 1 : 0;
    if (want) uniforms.uSel.value = selMat;
    uniforms.uHL.value = THREE.MathUtils.damp(uniforms.uHL.value, want, 8, Math.min(dt, 0.05));
  });

  return (
    <mesh ref={innerRef} visible={false}>
      <sphereGeometry args={[data.radius, 128, 64]} />
      <meshStandardMaterial
        map={tex.color}
        bumpMap={tex.bump ?? null}
        bumpScale={data.bumpScale ?? 1}
        roughnessMap={tex.rough ?? null}
        roughness={tex.rough ? 1 : 0.92}
        metalness={0}
        onBeforeCompile={patch}
        customProgramCacheKey={() => 'surface-unwrap'}
      />
    </mesh>
  );
}
