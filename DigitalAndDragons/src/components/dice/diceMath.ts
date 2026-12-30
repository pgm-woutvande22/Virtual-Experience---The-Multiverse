import type { RapierRigidBody } from '@react-three/rapier'
import { BufferGeometry, Euler, Quaternion, Vector3 } from 'three'

import {
  DICE,
  DIE_SPACING,
  type DieFace,
  type DieLaunch,
  type DieThrow,
  type DieType,
  THROW_ORIGIN,
  THROW_TARGET,
} from './diceConfig'

// Finds the direction of every flat face of a die (4 for a D4, 20 for a D20, ...)
export function getFaceNormals(geometry: BufferGeometry) {
  const pos = geometry.attributes.position
  const index = geometry.index
  const triangles = (index ? index.count : pos.count) / 3
  const a = new Vector3()
  const b = new Vector3()
  const c = new Vector3()
  const normals: Vector3[] = []

  for (let i = 0; i < triangles; i++) {
    a.fromBufferAttribute(pos, index ? index.getX(i * 3) : i * 3)
    b.fromBufferAttribute(pos, index ? index.getX(i * 3 + 1) : i * 3 + 1)
    c.fromBufferAttribute(pos, index ? index.getX(i * 3 + 2) : i * 3 + 2)

    const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize()

    // a face is made of several triangles: only keep directions we haven't seen yet
    if (!normals.some(n => n.dot(normal) > 0.99)) normals.push(normal)
  }

  return normals
}

// Returns the face pointing most up (or most down, for a D4) at the given rotation
export function getRolledFace(faces: DieFace[], rotation: Quaternion, readFrom: 'top' | 'bottom') {
  let best = faces[0]
  let bestY = readFrom === 'top' ? -Infinity : Infinity

  for (const face of faces) {
    const y = new Vector3(...face.normal).applyQuaternion(rotation).y
    if (readFrom === 'top' ? y > bestY : y < bestY) {
      bestY = y
      best = face
    }
  }

  return best
}

// Makes a lying die jump up and spin.
// Sets the speed directly instead of pushing, so every die reacts the same whatever its weight
export function flipDie(body: RapierRigidBody, { lift, spin, spread }: DieThrow) {
  body.setLinvel({
    x: random(-spread, spread) * 2,
    y: lift * random(1.3, 1.6),
    z: random(-spread, spread) * 2,
  }, true)

  body.setAngvel({
    x: random(-spin, spin),
    y: random(-spin, spin),
    z: random(-spin, spin),
  }, true)
}

// The number a die that has landed shows
export function readDie(body: RapierRigidBody, type: DieType) {
  const { x, y, z, w } = body.rotation()
  return getRolledFace(DICE[type].faces, new Quaternion(x, y, z, w), DICE[type].readFrom).value
}

// Debug: a die lying still on the ground with the given number on top
export function createStillDie(type: DieType, value: number, geometry: BufferGeometry, ground: Vector3): DieLaunch {
  const { faces, readFrom } = DICE[type]
  const normal = new Vector3(...(faces.find(face => face.value === value) ?? faces[0]).normal).normalize()
  const up = new Vector3(0, readFrom === 'top' ? 1 : -1, 0)
  const rotation = new Quaternion().setFromUnitVectors(normal, up)

  // how far the lowest corner is below the middle of the die
  const pos = geometry.attributes.position
  const corner = new Vector3()
  let lowest = 0
  for (let i = 0; i < pos.count; i++) {
    lowest = Math.min(lowest, corner.fromBufferAttribute(pos, i).applyQuaternion(rotation).y)
  }

  const { x, y, z } = new Euler().setFromQuaternion(rotation)
  return {
    type,
    position: [ground.x, ground.y - lowest, ground.z],
    rotation: [x, y, z],
    velocity: [0, 0, 0],
    spin: [0, 0, 0],
    hue: Math.random(),
    canBeSpecial: true,
  }
}

// Debug: prints a ready-to-paste faces list for diceConfig.ts.
// Faces already mapped keep their number, the rest get value 0. "face i" matches the labels on screen.
export function logFacesForConfig(type: string, normals: Vector3[], faces: DieFace[]) {
  const list = normals
    .map((n, i) => {
      const mapped = faces.find(face => face.value > 0 && new Vector3(...face.normal).dot(n) > 0.99)
      const normal = n.toArray().map(x => +x.toFixed(3)).join(', ')
      return `{ value: ${mapped ? mapped.value : 0}, normal: [${normal}] }, // face ${i}`
    })
    .join('\n')

  console.log(`${type} faces:\n${list}`)
}

const random = (min: number, max: number) => min + Math.random() * (max - min)

// Works out a throw for a set of dice: each one starts next to the others at `origin`,
// flies towards a random spot around `target` and gets a random rotation and spin.
// Call it when the player throws (in a click handler), not while rendering.
export function createThrow(
  types: DieType[],
  settings: DieThrow,
  origin = THROW_ORIGIN,
  target = THROW_TARGET,
): DieLaunch[] {
  const { speed, lift, spin, spread } = settings
  const [ox, oy, oz] = origin
  const [tx, , tz] = target

  // sideways, seen from the thrower
  const side = new Vector3(oz - tz, 0, tx - ox).normalize()

  return types.map((type, i) => {
    // line the dice up next to each other, centred on the origin
    const offset = (i - (types.length - 1) / 2) * DIE_SPACING
    const position: [number, number, number] = [
      ox + side.x * offset + random(-0.3, 0.3),
      oy + random(0, 0.5),
      oz + side.z * offset,
    ]

    // aim at a random spot around the target, horizontally
    const direction = new Vector3(
      tx + side.x * offset * 0.5 + random(-spread, spread) - position[0],
      0,
      tz + side.z * offset * 0.5 + random(-spread, spread) - position[2],
    ).normalize()

    const throwSpeed = speed * random(0.85, 1.1)

    return {
      type,
      position,
      rotation: [random(0, Math.PI * 2), random(0, Math.PI * 2), random(0, Math.PI * 2)],
      velocity: [direction.x * throwSpeed, lift * random(0.8, 1.2), direction.z * throwSpeed],
      spin: [random(-spin, spin), random(-spin, spin), random(-spin, spin)],
      hue: Math.random(), // random colour, see diceMaterial.ts
      canBeSpecial: true,
    }
  })
}
