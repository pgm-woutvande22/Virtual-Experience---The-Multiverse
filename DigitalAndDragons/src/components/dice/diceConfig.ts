export type DieType = 'D4' | 'D6' | 'D8' | 'D12' | 'D20'

// The looks a D20 can get when it lands
export type SpecialRoll = 'golden' | 'cursed'

export type DieFace = {
  value: number // the number printed on this face
  normal: [number, number, number] // the direction the face points in, in the die's own space
}

export type DiePhysics = {
  mass: number // same mass for every die, so they all react the same to throws and collisions
  restitution: number // bounciness: 0 = no bounce, 1 = bounces back to the same height
  friction: number // grip on the table: low = slides, high = tumbles
  linearDamping: number // air resistance on movement
  angularDamping: number // resistance on spinning, stops the endless rocking
}

export type DieThrow = {
  speed: number // how fast the dice fly towards the middle of the table
  lift: number // upward speed, makes the throw arc
  spin: number // max random spin speed (radians per second) around each axis
  spread: number // how much the dice and their landing spots are scattered
}

// Everything one die needs to be thrown: worked out once when you throw (see createThrow in diceMath.ts)
export type DieLaunch = {
  type: DieType
  position: [number, number, number]
  rotation: [number, number, number]
  velocity: [number, number, number]
  spin: [number, number, number]
  hue: number
  canBeSpecial?: boolean // a D20 turns to gold on a 20, and cracks on a 1
}

export type DieConfig = {
  faces: DieFace[]
  readFrom: 'top' | 'bottom' // D4s are read from the face pointing down
  physics?: Partial<DiePhysics> // optional overrides for this die only, e.g. physics: { friction: 1.2 }
}

// Each die's faces. Empty lists still need mapping: render <Die type="D20" showFaces />,
// copy the list it logs to the console and fill in the numbers you see on each face.
export const DICE: Record<DieType, DieConfig> = {
  // TODO: replace every `value: 0` with the number on that face (check with showcase + showFaces)
  D4: {
    readFrom: 'bottom', // a D4 lands on a face, so the face pointing down decides the result
    faces: [
      { value: 4, normal: [0, -1, 0] }, // bottom face (point facing up)
      { value: 3, normal: [-0.943, 0.333, 0] }, // side face, -X
      { value: 2, normal: [0.471, 0.333, -0.817] }, // side face, +X -Z
      { value: 1, normal: [0.471, 0.333, 0.817] }, // side face, +X +Z
    ],
  },
  D6: {
    readFrom: 'top',
    faces: [
      { value: 1, normal: [0, 1, 0] }, // +Y
      { value: 6, normal: [0, -1, 0] }, // -Y
      { value: 4, normal: [1, 0, 0] }, // +X
      { value: 3, normal: [-1, 0, 0] }, // -X
      { value: 2, normal: [0, 0, 1] }, // +Z
      { value: 5, normal: [0, 0, -1] }, // -Z
    ],
  },
  // TODO: replace every `value: 0` with the number on that face (check with showcase + showFaces)
  D8: {
    readFrom: 'top',
    faces: [
      { value: 6, normal: [0.577, -0.577, 0.577] }, // face 0
      { value: 4, normal: [-0.577, -0.577, 0.577] }, // face 1
      { value: 1, normal: [-0.577, -0.577, -0.577] }, // face 2
      { value: 8, normal: [0.577, -0.577, -0.577] }, // face 3
      { value: 2, normal: [0.577, 0.577, 0.577] }, // face 4
      { value: 5, normal: [-0.577, 0.577, 0.577] }, // face 5
      { value: 7, normal: [-0.577, 0.577, -0.577] }, // face 6
      { value: 3, normal: [0.577, 0.577, -0.577] }, // face 7
    ],
  },
  D12: {
    faces: [
      { value: 9, normal: [0, -0.526, 0.851] }, // face 0
      { value: 6, normal: [-0.851, 0, 0.526] }, // face 1
      { value: 4, normal: [-0.526, -0.851, 0] }, // face 2
      { value: 10, normal: [0.526, -0.851, 0] }, // face 3
      { value: 11, normal: [0, 0.526, 0.851] }, // face 4
      { value: 1, normal: [-0.851, 0, -0.526] }, // face 5
      { value: 5, normal: [-0.526, 0.851, 0] }, // face 6
      { value: 12, normal: [0.851, 0, 0.526] }, // face 7
      { value: 2, normal: [0, -0.526, -0.851] }, // face 8
      { value: 7, normal: [0.526, 0.851, 0] }, // face 9
      { value: 8, normal: [0.851, 0, -0.526] }, // face 10
      { value: 3, normal: [0, 0.526, -0.851] }, // face 11
    ],
    readFrom: 'top',
  },
  D20: {
    readFrom: 'top',
    faces: [
      { value: 10, normal: [0, -0.934, 0.357] }, // face 0
      { value: 12, normal: [0, -0.934, -0.357] }, // face 1
      { value: 9, normal: [0, 0.934, 0.357] }, // face 2
      { value: 11, normal: [0, 0.934, -0.357] }, // face 3
      { value: 20, normal: [-0.934, -0.357, 0] }, // face 4
      { value: 14, normal: [-0.934, 0.357, 0] }, // face 5
      { value: 7, normal: [0.934, -0.357, 0] }, // face 6
      { value: 1, normal: [0.934, 0.357, 0] }, // face 7
      { value: 16, normal: [-0.357, 0, 0.934] }, // face 8
      { value: 3, normal: [0.357, 0, 0.934] }, // face 9
      { value: 18, normal: [-0.357, 0, -0.934] }, // face 10
      { value: 5, normal: [0.357, 0, -0.934] }, // face 11
      { value: 8, normal: [-0.577, -0.577, 0.577] }, // face 12
      { value: 6, normal: [-0.577, 0.577, 0.577] }, // face 13
      { value: 2, normal: [-0.577, -0.577, -0.577] }, // face 14
      { value: 4, normal: [-0.577, 0.577, -0.577] }, // face 15
      { value: 17, normal: [0.577, -0.577, 0.577] }, // face 16
      { value: 19, normal: [0.577, 0.577, 0.577] }, // face 17
      { value: 15, normal: [0.577, -0.577, -0.577] }, // face 18
      { value: 13, normal: [0.577, 0.577, -0.577] }, // face 19
    ],
  },
}

// Physics settings, shared by every die (tune them live in the Leva panel, then copy them here)
export const DIE_PHYSICS: DiePhysics = {
  mass: 1,
  restitution: 0.5,
  friction: 0.5,
  linearDamping: 0.04,
  angularDamping: 0.5,
}

// How the dice are thrown (tune them live in the Leva panel, then copy them here)
export const DIE_THROW: DieThrow = {
  speed: 13,
  lift: 6,
  spin: 30,
  spread: 1.5,
}

// Where the dice are thrown from and where they aim for (the middle of the table)
export const THROW_ORIGIN: [number, number, number] = [-8, 2, 0]
export const THROW_TARGET: [number, number, number] = [0, -2, 0]

// Space between dice when several are thrown at once, so they don't start inside each other
export const DIE_SPACING = 2.2
