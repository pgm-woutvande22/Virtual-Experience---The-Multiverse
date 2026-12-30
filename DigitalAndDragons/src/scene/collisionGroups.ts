import { interactionGroups } from '@react-three/rapier'

const ALL_GROUPS = [...Array(16).keys()]

export const HITS_EVERYTHING = interactionGroups(ALL_GROUPS)
// The walls around the play area are in group 1. Things that are allowed through ignore that group
export const PLAY_AREA_WALLS = interactionGroups(1)
export const IGNORE_PLAY_AREA_WALLS = interactionGroups(0, ALL_GROUPS.filter(group => group !== 1))
