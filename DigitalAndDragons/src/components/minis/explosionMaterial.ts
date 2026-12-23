import {
  BoxGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'

import { TABLE_HALF_SIZE } from '../../scene/Table'
import { SETTINGS } from '../../settings'

const CUBE_COUNT = 100

// What's inside a mini: this part of the cubes is blood or bone, the rest has the colours of the mini
const BLOOD_AMOUNT = 0.25
const BONE_AMOUNT = 0.15
const BLOOD_COLOR = '#b00012'
const BONE_COLOR = '#f2ead8'

// The stains the blood leaves on the table
const SPLAT_COLOR = 'vec3(0.3, 0.0, 0.006)'
const SPLAT_SIZE = [0.25, 0.5] // smallest and biggest radius, a square of the grid is 2 wide
const BIG_SPLAT_SIZE = 0.8 // the one where the mini stood
const SPLAT_PIXEL = 0.1 // size of the blocks they're made of

const GRAVITY = 26
const CUBE_SIZE = [0.1, 0.26] // smallest and biggest

const random = (min: number, max: number) => min + Math.random() * (max - min)

const pickColor = (miniColor: string) => {
  if (!SETTINGS.gore) return miniColor

  const pick = Math.random()
  if (pick < BLOOD_AMOUNT) return BLOOD_COLOR
  if (pick < BLOOD_AMOUNT + BONE_AMOUNT) return BONE_COLOR
  return miniColor
}

// Cubes that together have about the shape of a mini: a cone (the hat) on a round base,
// and a splat on every spot where a blood cube is going to land
export const createExplosionGeometries = (hatColor: string) => {
  const box = new BoxGeometry(1, 1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = box.index
  geometry.attributes = { ...box.attributes }
  geometry.instanceCount = CUBE_COUNT

  const start = new Float32Array(CUBE_COUNT * 3)
  const velocity = new Float32Array(CUBE_COUNT * 3)
  const color = new Float32Array(CUBE_COUNT * 3)
  const seed = new Float32Array(CUBE_COUNT)
  const splats = [{ x: 0, z: 0, radius: BIG_SPLAT_SIZE, time: 0 }]

  for (let i = 0; i < CUBE_COUNT; i++) {
    const isBase = i % 4 === 0
    const height = isBase ? 0.1 : random(0.15, 1.7)
    const width = isBase ? 1 : 0.62 * (1 - (height - 0.15) / 1.6)
    const angle = random(0, Math.PI * 2)
    const x = Math.cos(angle)
    const z = Math.sin(angle)
    const distance = width * Math.sqrt(Math.random())
    const outwards = random(1.5, 7)

    start.set([x * distance, height, z * distance], i * 3)
    velocity.set([x * outwards, random(4, 8), z * outwards], i * 3)
    const cubeColor = pickColor(isBase ? '#17131c' : hatColor)
    new Color(cubeColor).multiplyScalar(random(0.7, 1.3)).toArray(color, i * 3)
    seed[i] = Math.random()

    if (cubeColor === BLOOD_COLOR) {
      const [vx, vy, vz] = velocity.subarray(i * 3, i * 3 + 3)
      const fall = height - MathUtils.lerp(CUBE_SIZE[0], CUBE_SIZE[1], seed[i] ** 2) / 2
      const time = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * Math.max(fall, 0))) / GRAVITY // same as in the shader below
      splats.push({
        x: start[i * 3] + vx * time,
        z: start[i * 3 + 2] + vz * time,
        radius: MathUtils.lerp(SPLAT_SIZE[0], SPLAT_SIZE[1], seed[i]), // bigger cubes leave bigger stains
        time,
      })
    }
  }

  geometry.setAttribute('start', new InstancedBufferAttribute(start, 3))
  geometry.setAttribute('velocity', new InstancedBufferAttribute(velocity, 3))
  geometry.setAttribute('cubeColor', new InstancedBufferAttribute(color, 3))
  geometry.setAttribute('seed', new InstancedBufferAttribute(seed, 1))

  const plane = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2) // flat on the table, from -1 to 1
  const splatGeometry = new InstancedBufferGeometry()
  splatGeometry.index = plane.index
  splatGeometry.attributes = { ...plane.attributes }
  splatGeometry.instanceCount = splats.length
  const splatData = new Float32Array(splats.flatMap(({ x, z, radius, time }) => [x, z, radius, time]))
  splatGeometry.setAttribute('splat', new InstancedBufferAttribute(splatData, 4))

  return { cubeGeometry: geometry, splatGeometry }
}

// The cubes fly up, bounce once on the table and shrink away. uTime is in seconds, uLife is how long it all takes
export const createCubeMaterial = (life: number) => new ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uLife: { value: life } },
  vertexShader: /* glsl */ `
    attribute vec3 start;
    attribute vec3 velocity;
    attribute vec3 cubeColor;
    attribute float seed;
    uniform float uTime;
    uniform float uLife;
    varying vec3 vColor;

    const float GRAVITY = ${GRAVITY.toFixed(1)};

    mat3 turn(vec3 axis, float angle) {
      float s = sin(angle);
      float c = cos(angle);
      float o = 1.0 - c;
      return mat3(
        o * axis.x * axis.x + c, o * axis.x * axis.y + axis.z * s, o * axis.z * axis.x - axis.y * s,
        o * axis.x * axis.y - axis.z * s, o * axis.y * axis.y + c, o * axis.y * axis.z + axis.x * s,
        o * axis.z * axis.x + axis.y * s, o * axis.y * axis.z - axis.x * s, o * axis.z * axis.z + c);
    }

    void main() {
      float size = mix(${CUBE_SIZE[0]}, ${CUBE_SIZE[1]}, seed * seed);
      float floorHeight = size * 0.5;

      // when it hits the table, and when the bounce after that ends
      float landing = (velocity.y + sqrt(velocity.y * velocity.y + 2.0 * GRAVITY * max(start.y - floorHeight, 0.0))) / GRAVITY;
      float bounceSpeed = (GRAVITY * landing - velocity.y) * 0.4;
      float bounce = 2.0 * bounceSpeed / GRAVITY;

      float air = min(uTime, landing);
      float after = clamp(uTime - landing, 0.0, bounce);
      vec3 center = start;
      center.xz += velocity.xz * (air + after * 0.4);
      center.y = uTime < landing
        ? start.y + velocity.y * air - 0.5 * GRAVITY * air * air
        : floorHeight + bounceSpeed * after - 0.5 * GRAVITY * after * after;

      // tumble in the air, lie flat after the bounce
      float lying = smoothstep(landing, landing + bounce, uTime);
      vec3 axis = normalize(vec3(velocity.z, 0.3, -velocity.x));
      mat3 spin = turn(axis, (seed * 6.0 + uTime * 12.0) * (1.0 - lying));

      float shrink = 1.0 - smoothstep(uLife * (0.55 + seed * 0.25), uLife * (0.75 + seed * 0.25), uTime);
      vec3 light = normalize(vec3(3.0, 5.0, 2.0)); // same direction as the light in Experience
      vColor = cubeColor * (0.55 + 0.6 * max(dot(spin * normal, light), 0.0));

      gl_Position = projectionMatrix * modelViewMatrix * vec4(center + spin * position * size * shrink, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vColor;

    void main() {
      gl_FragColor = vec4(vColor, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// Pixelated blood stains, each one appears when its cube hits the table
export const createSplatMaterial = () => new ShaderMaterial({
  transparent: true, // drawn after the table, in order, so overlapping stains don't flicker
  depthWrite: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: /* glsl */ `
    attribute vec4 splat; // x, z, radius, time it appears
    uniform float uTime;
    varying vec2 vSpot;
    flat varying vec2 vCenter;
    flat varying float vRadius;

    void main() {
      // spreads out in a few quick steps
      float grown = ceil(clamp((uTime - splat.w) / 0.15, 0.0, 1.0) * 4.0) / 4.0;
      vRadius = splat.z * grown;
      vCenter = (modelMatrix * vec4(splat.x, 0.0, splat.y, 1.0)).xz;

      vec4 world = modelMatrix * vec4(splat.x + position.x * vRadius, 0.02, splat.y + position.z * vRadius, 1.0);
      vSpot = world.xz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 vSpot;
    flat varying vec2 vCenter;
    flat varying float vRadius;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      // all stains share one grid of blocks on the table
      vec2 block = floor(vSpot / ${SPLAT_PIXEL});
      vec2 middle = (block + 0.5) * ${SPLAT_PIXEL};
      if (max(abs(middle.x), abs(middle.y)) > ${TABLE_HALF_SIZE.toFixed(1)}) discard; // off the table

      // a blob with uneven arms, different for every stain
      vec2 offset = middle - vCenter;
      float angle = atan(offset.y, offset.x);
      float seed = hash(floor(vCenter * 50.0)) * 6.28;
      float arms = 0.6 + 0.17 * sin(angle * 3.0 + seed) + 0.13 * sin(angle * 7.0 + seed * 3.0);
      float distance = length(offset) / vRadius;

      // and some loose drops around it
      bool drop = distance < 0.95 && hash(block) > 0.88;
      if (distance > arms && !drop) discard;

      gl_FragColor = vec4(${SPLAT_COLOR} * (0.75 + 0.5 * step(0.7, hash(block + 7.0))), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})
