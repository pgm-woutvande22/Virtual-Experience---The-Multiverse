import { BufferGeometry, Quaternion, Vector3 } from 'three'

import type { DieFace } from './diceConfig'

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
