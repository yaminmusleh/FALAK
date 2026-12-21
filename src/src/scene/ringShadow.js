// Patches Saturn's MeshStandardMaterial so the rings cast an analytic shadow onto the globe.
// The ray from each surface point towards the Sun is intersected with the ring plane and the
// ring texture's alpha at that radius decides how dark the point becomes.
export function createRingShadowPatch({ ringTexture, center, normal, sunDir, inner, outer }) {
  return (shader) => {
    shader.uniforms.uRingTex = { value: ringTexture };
    shader.uniforms.uRingCenter = { value: center };
    shader.uniforms.uRingNormal = { value: normal };
    shader.uniforms.uRingSun = { value: sunDir };
    shader.uniforms.uRingInner = { value: inner };
    shader.uniforms.uRingOuter = { value: outer };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRingWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRingWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vRingWPos;
        uniform sampler2D uRingTex;
        uniform vec3 uRingCenter;
        uniform vec3 uRingNormal;
        uniform vec3 uRingSun;
        uniform float uRingInner;
        uniform float uRingOuter;
        float ringShadow(vec3 p) {
          vec3 q = p - uRingCenter;
          float denom = dot(uRingNormal, uRingSun);
          if (abs(denom) < 1e-3) return 1.0;
          float t = -dot(uRingNormal, q) / denom;
          if (t <= 0.0) return 1.0;
          float r = length(q + t * uRingSun);
          float u = (r - uRingInner) / (uRingOuter - uRingInner);
          if (u < 0.0 || u > 1.0) return 1.0;
          return 1.0 - texture2D(uRingTex, vec2(u, 0.5)).a * 0.92;
        }`,
      )
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= ringShadow(vRingWPos);');
  };
}
