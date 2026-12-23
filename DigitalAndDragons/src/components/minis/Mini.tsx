import MiniController, { type MiniControllerProps } from './MiniController'
import MiniModel from './MiniModel'

type MiniProps = Omit<MiniControllerProps, 'children'>

const Mini = (props: MiniProps) => (
  <MiniController {...props}>
    <MiniModel />
  </MiniController>
)

export default Mini
