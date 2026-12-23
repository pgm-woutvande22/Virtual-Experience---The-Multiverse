import type { Material, MeshStandardMaterial } from 'three'

export const GOLD_COLOR = 'vec3(0.95, 0.38, 0.01)'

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
// To turn it to gold, animate uGold in material.userData from 0 to 1, and uTime to move the glint.
// To make it go grey and crack, animate uCurse from 0 to 1
export function createHueShiftedMaterial(base: Material, hue: number) {
  const material = (base as MeshStandardMaterial).clone()
  const uniforms = {
    uHue: { value: hue * Math.PI * 2 },
    uGold: { value: 0 },
    uCurse: { value: 0 },
    uTime: { value: 0 },
  }
  material.userData = uniforms

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `
        #include <common>
        varying vec3 vDiePosition;
      `)
      .replace('#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        vDiePosition = position;
      `)

    shader.fragmentShader = shader.fragmentShader
      // 1. declare the settings and a function that rotates a colour around the grey axis
      .replace('#include <common>', /* glsl */ `
        #include <common>
        uniform float uHue;
        uniform float uGold;
        uniform float uCurse;
        uniform float uTime;
        varying vec3 vDiePosition;
        ${HUE_SHIFT_GLSL}

        // How far this spot is from the nearest crack. Cracks are the borders between random cells
        float crackDistance(vec3 p) {
          vec3 cell = floor(p);
          float nearest = 9.0;
          float second = 9.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 neighbour = cell + vec3(x, y, z);
            vec3 seed = vec3(dot(neighbour, vec3(127.1, 311.7, 74.7)), dot(neighbour, vec3(269.5, 183.3, 246.1)), dot(neighbour, vec3(113.5, 271.9, 124.6)));
            float d = distance(p, neighbour + fract(sin(seed) * 43758.55));
            if (d < nearest) { second = nearest; nearest = d; }
            else second = min(second, d);
          }
          return second - nearest;
        }
      `)
      // 2. right after the texture is read, shift its colour or turn it to gold
      .replace('#include <map_fragment>', /* glsl */ `
        #include <map_fragment>
        float dieLight = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float dieDark = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        float dieColored = step(0.4, (dieLight - dieDark) / max(dieLight, 0.001)); // 0 on the numbers
        diffuseColor.rgb = hueShift(diffuseColor.rgb, uHue);

        // the gold appears in random little blocks
        vec3 goldBlock = floor(vDiePosition * 7.0 + 0.01);
        float goldOrder = fract(sin(dot(goldBlock, vec3(12.99, 78.23, 37.72))) * 43758.55);
        float isGold = step(goldOrder, uGold * 1.01 - 0.005);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.12, 0.03, 0.0), ${GOLD_COLOR}, dieColored), isGold); // dark numbers

        // cursed: the colour drains away and black cracks spread, in little blocks
        if (uCurse > 0.0) {
          float grey = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2 + grey * 0.6), uCurse);
          vec3 crackBlock = (floor(vDiePosition * 18.0 + 0.01) + 0.5) / 18.0;
          if (crackDistance(crackBlock * 1.2) < uCurse * 0.07) diffuseColor.rgb = vec3(0.004);
        }
      `)
      // 3. after the lighting: gold is brighter, and a pixelated glint slides over it
      .replace('#include <opaque_fragment>', /* glsl */ `
        #include <opaque_fragment>
        vec2 glintBlock = floor(gl_FragCoord.xy / 5.0);
        float glint = step(0.88, fract((glintBlock.x + glintBlock.y) / 40.0 - uTime * 0.7));
        gl_FragColor.rgb += isGold * (${GOLD_COLOR} * 0.12 * dieColored + glint * 0.45);
      `)
  }

  return material
}
