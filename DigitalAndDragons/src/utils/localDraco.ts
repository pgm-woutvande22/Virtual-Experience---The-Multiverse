import { useGLTF } from '@react-three/drei'

// Unpacks compressed models with the decoder in public/draco instead of one from the internet,
// so the game also works offline. Import this before anything that loads a model
useGLTF.setDecoderPath('/draco/')
