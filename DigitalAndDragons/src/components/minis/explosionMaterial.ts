import { BoxGeometry, Color, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial } from 'three'

const CUBE_COUNT = 100

// What's inside a mini: this part of the cubes is blood or bone, the rest has the colours of the mini
const BLOOD_AMOUNT = 0.35
const BONE_AMOUNT = 0.15
const BLOOD_COLOR = '#b00012'
const BONE_COLOR = '#f2ead8'

const random = (min: number, max: number) => min + Math.random() * (max - min)

const pickColor = (miniColor: string) => {
  const pick = Math.random()
  if (pick < BLOOD_AMOUNT) return BLOOD_COLOR
  if (pick < BLOOD_AMOUNT + BONE_AMOUNT) return BONE_COLOR
  return miniColor
}

// Cubes that together have about the shape of a mini: a cone (the hat) on a round base
export const createCubeGeometry = (hatColor: string) => {
  const box = new BoxGeometry(1, 1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = box.index
  geometry.attributes = { ...box.attributes }
  geometry.instanceCount = CUBE_COUNT

  const start = new Float32Array(CUBE_COUNT * 3)
  const velocity = new Float32Array(CUBE_COUNT * 3)
  const color = new Float32Array(CUBE_COUNT * 3)
  const seed = new Float32Array(CUBE_COUNT)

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
    new Color(pickColor(isBase ? '#17131c' : hatColor)).multiplyScalar(random(0.7, 1.3)).toArray(color, i * 3)
    seed[i] = Math.random()
  }

  geometry.setAttribute('start', new InstancedBufferAttribute(start, 3))
  geometry.setAttribute('velocity', new InstancedBufferAttribute(velocity, 3))
  geometry.setAttribute('cubeColor', new InstancedBufferAttribute(color, 3))
  geometry.setAttribute('seed', new InstancedBufferAttribute(seed, 1))
  return geometry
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

    const float GRAVITY = 26.0;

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
      float size = mix(0.1, 0.26, seed * seed);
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
