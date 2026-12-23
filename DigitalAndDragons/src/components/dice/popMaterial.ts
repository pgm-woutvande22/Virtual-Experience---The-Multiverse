import { BufferAttribute, BufferGeometry, DoubleSide, type Material, ShaderMaterial, Vector3 } from 'three'

import type { SpecialRoll } from './diceConfig'
import { createHueShiftedMaterial, GOLD_COLOR, HUE_SHIFT_GLSL } from './diceMaterial'

// uPop goes from 0 (normal die) to 1 (gone). Until BURST it swells up, after that it tears open
const BURST = 0.4

// Size of the square blocks everything is made of, compared to the radius of the die. Higher = chunkier
const PIXEL_SIZE = 0.12

// The colour of the die: the red from the GLB with its hue shifted, gold or grey
const DIE_COLOR = `mix(mix(hueShift(vec3(0.7, 0.05, 0.04), uHue), ${GOLD_COLOR}, uGold), vec3(0.2), uCurse)`

// Shader function: how many screen pixels wide one block is, for a die at this distance from the camera
const BLOCK_GLSL = /* glsl */ `
  uniform float uRadius; // of the die
  uniform float uPixels; // height of the screen in pixels

  float blockSize(float distance) {
    return max(1.0, floor(${PIXEL_SIZE} * uRadius * uPixels * 0.5 * projectionMatrix[1][1] / distance + 0.5));
  }
`

// The die's own material, that turns into a pixelated soap bubble and pops. Set the values in material.userData to animate it
export function createPopMaterial(base: Material, hue: number, special: SpecialRoll | null, radius: number) {
  const material = createHueShiftedMaterial(base, hue)
  const shiftHue = material.onBeforeCompile
  const uniforms = { uPop: { value: 0 }, uPixels: { value: 1 }, uRadius: { value: radius } }

  material.userData.uGold.value = special === 'golden' ? 1 : 0
  material.userData.uCurse.value = special === 'cursed' ? 1 : 0
  Object.assign(material.userData, uniforms)
  material.side = DoubleSide // you can look inside through the holes

  material.onBeforeCompile = (shader, renderer) => {
    shiftHue(shader, renderer)
    Object.assign(shader.uniforms, uniforms)

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `
        #include <common>
        uniform float uPop;
        varying vec3 vPopPosition;
        flat varying float vBlock;
        ${BLOCK_GLSL}
      `)
      // swell up with a wobble, then shoot outwards while it tears
      .replace('#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        vPopPosition = position;
        vBlock = blockSize(-(modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z);
        float swell = smoothstep(0.0, ${BURST}, uPop);
        float burst = smoothstep(${BURST}, 1.0, uPop);
        float wobble = sin(uPop * 40.0 + position.y * 4.0) * 0.06 * swell * (1.0 - burst);
        transformed *= 1.0 + swell * 0.25 + burst * 0.35 + wobble;
      `)

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `
        #include <common>
        uniform float uPop;
        varying vec3 vPopPosition;
        flat varying float vBlock;

        float popHash(vec3 p) {
          return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
        }

        // smooth 3D noise, 0 to 1
        float popNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(popHash(i), popHash(i + vec3(1, 0, 0)), f.x),
                mix(popHash(i + vec3(0, 1, 0)), popHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(popHash(i + vec3(0, 0, 1)), popHash(i + vec3(1, 0, 1)), f.x),
                mix(popHash(i + vec3(0, 1, 1)), popHash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z);
        }
      `)
      // after the lighting: add the bubble shades, then cut the holes
      .replace('#include <opaque_fragment>', /* glsl */ `
        #include <opaque_fragment>
        float popSwell = smoothstep(0.0, ${BURST}, uPop);
        float popBurst = smoothstep(${BURST}, 1.0, uPop);

        // use the middle of the block this pixel is in, so the whole block looks the same
        vec2 toMiddle = (floor(gl_FragCoord.xy / vBlock) + 0.5) * vBlock - gl_FragCoord.xy;
        vec3 popPosition = vPopPosition + dFdx(vPopPosition) * toMiddle.x + dFdy(vPopPosition) * toMiddle.y;
        vec3 popView = vViewPosition + dFdx(vViewPosition) * toMiddle.x + dFdy(vViewPosition) * toMiddle.y;

        // bands from dark to light in the die's own colour, that shift with the viewing angle
        float popRim = 1.0 - abs(dot(normalize(normal), normalize(popView)));
        float popWave = abs(fract(popRim * 1.5 + popPosition.y * 0.4 + uPop) * 2.0 - 1.0);
        float popShade = floor(popWave * 3.99) / 3.0; // 4 flat shades
        vec3 popColor = ${DIE_COLOR};
        popColor = mix(popColor * 0.5, mix(popColor, vec3(1.0), 0.45), popShade);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, popColor, popSwell * (0.35 + 0.4 * popRim));

        // the skin tears from one side to the other, block by block, with a hard white edge
        float popSide = dot(normalize(popPosition), normalize(vec3(0.5, 0.7, 0.5))) * 0.5 + 0.5;
        float popSkin = (1.0 - popSide) * 0.6 + popNoise(popPosition * 4.0) * 0.4;
        float popLeft = popSkin - popBurst * 1.05;
        if (popBurst > 0.0) {
          if (popLeft < 0.0) discard;
          if (popLeft < 0.05) gl_FragColor.rgb = vec3(1.0);
        }
      `)
  }

  return material
}

const DROPLET_COUNT = 40

// Droplets start in the middle of the die, the shader below moves them.
// Every pop uses the same ones, but they look different because every die lies differently
const createDropletGeometry = () => {
  const directions = new Float32Array(DROPLET_COUNT * 3)
  const seeds = new Float32Array(DROPLET_COUNT)

  for (let i = 0; i < DROPLET_COUNT; i++) {
    new Vector3().randomDirection().toArray(directions, i * 3)
    seeds[i] = Math.random()
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(directions, 3))
  geometry.setAttribute('seed', new BufferAttribute(seeds, 1))
  return geometry
}

export const DROPLET_GEOMETRY = createDropletGeometry()

// The little drops that fly off when the die bursts
export const createDropletMaterial = (hue: number, special: SpecialRoll | null, radius: number) => new ShaderMaterial({
  // drawn last and on top, otherwise the table cuts droplets in half
  transparent: true,
  depthTest: false,
  depthWrite: false,
  uniforms: {
    uPop: { value: 0 },
    uHue: { value: hue * Math.PI * 2 },
    uGold: { value: special === 'golden' ? 1 : 0 },
    uCurse: { value: special === 'cursed' ? 1 : 0 },
    uRadius: { value: radius },
    uPixels: { value: 1 },
  },
  vertexShader: /* glsl */ `
    attribute float seed;
    uniform float uPop;
    varying float vSeed;
    flat varying float vBlocks;
    ${BLOCK_GLSL}

    void main() {
      vSeed = seed;
      float burst = clamp((uPop - ${BURST}) / (1.0 - ${BURST}), 0.0, 1.0);
      float flown = 1.0 - pow(1.0 - burst, 3.0); // fast at first, then slowing down

      vec4 world = modelMatrix * vec4(position * uRadius * (1.1 + flown * (0.6 + seed * 1.4)), 1.0);
      world.y -= burst * burst * 0.8; // they drop a little at the end
      gl_Position = projectionMatrix * viewMatrix * world;

      // 2 to 4 blocks wide, losing a block at a time
      float block = blockSize(-(modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z);
      vBlocks = ceil((2.0 + floor(fract(seed * 7.0) * 3.0)) * (1.0 - burst));
      gl_PointSize = vBlocks * block;

      // snap to the same grid of blocks as the die
      vec2 screen = vec2(uPixels * projectionMatrix[1][1] / projectionMatrix[0][0], uPixels);
      vec2 corner = (gl_Position.xy / gl_Position.w * 0.5 + 0.5) * screen - gl_PointSize * 0.5;
      corner = floor(corner / block + 0.5) * block;
      gl_Position.xy = ((corner + gl_PointSize * 0.5) / screen * 2.0 - 1.0) * gl_Position.w;

      if (burst <= 0.0 || burst >= 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // off screen
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uHue;
    uniform float uGold;
    uniform float uCurse;
    varying float vSeed;
    flat varying float vBlocks;
    ${HUE_SHIFT_GLSL}

    void main() {
      // which block of the droplet this is, counted from the top left
      vec2 block = floor(gl_PointCoord * vBlocks);
      float last = vBlocks - 1.0;

      // bigger droplets look round without their corners
      bool corner = (block.x == 0.0 || block.x == last) && (block.y == 0.0 || block.y == last);
      if (vBlocks > 2.0 && corner) discard;

      vec3 color = ${DIE_COLOR} + floor(vSeed * 3.0) * 0.07;
      if (vBlocks > 2.0 && block == vec2(1.0)) color = vec3(1.0); // shiny spot
      gl_FragColor = vec4(color, 1.0);

      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})
