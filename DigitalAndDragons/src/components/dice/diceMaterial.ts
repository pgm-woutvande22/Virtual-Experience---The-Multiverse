import type { Material, MeshStandardMaterial } from 'three'

// Shader function that rotates a colour around the grey axis
export const HUE_SHIFT_GLSL = /* glsl */ `
  vec3 hueShift(vec3 color, float angle) {
    const vec3 k = vec3(0.57735);
    float c = cos(angle);
    return color * c + cross(k, color) * sin(angle) + k * dot(k, color) * (1.0 - c);
  }
`

// Copy of a die's material with the hue of its texture rotated (0 to 1 = once around the colour wheel).
// Coloured parts change colour, white/grey/black (like the numbers) stay the same.
export function createHueShiftedMaterial(base: Material, hue: number) {
  const material = (base as MeshStandardMaterial).clone()

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHue = { value: hue * Math.PI * 2 }

    shader.fragmentShader = shader.fragmentShader
      // 1. declare the setting and a function that rotates a colour around the grey axis
      .replace('#include <common>', /* glsl */ `
        #include <common>
        uniform float uHue;
        ${HUE_SHIFT_GLSL}
      `)
      // 2. right after the texture is read, shift its colour
      .replace('#include <map_fragment>', /* glsl */ `
        #include <map_fragment>
        diffuseColor.rgb = hueShift(diffuseColor.rgb, uHue);
      `)
  }

  return material
}
