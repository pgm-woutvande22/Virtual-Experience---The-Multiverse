// Moves a number to a goal with an even ease in and out, and arrives after exactly `duration` seconds.
// Picking a new goal halfway carries on from the current speed, so several moves in a row stay smooth
export class SmoothMove {
  value: number
  goal: number
  private duration: number
  private elapsed: number
  private curve = [0, 0, 0, 0, 0, 0]

  constructor(value: number, duration: number) {
    this.value = value
    this.goal = value
    this.duration = duration
    this.elapsed = duration // nothing to do yet
  }

  moveTo(goal: number) {
    if (goal === this.goal) return

    // speed and acceleration right now, measured per move instead of per second
    const progress = this.elapsed / this.duration
    const [, c1, c2, c3, c4, c5] = this.curve
    const moving = progress < 1
    const speed = moving
      ? c1 + progress * (2 * c2 + progress * (3 * c3 + progress * (4 * c4 + progress * 5 * c5)))
      : 0
    const acceleration = moving ? 2 * c2 + progress * (6 * c3 + progress * (12 * c4 + progress * 20 * c5)) : 0

    // the curve that starts like that and ends at the goal, standing still
    const distance = goal - this.value
    this.curve = [
      this.value,
      speed,
      acceleration / 2,
      10 * distance - 6 * speed - 1.5 * acceleration,
      -15 * distance + 8 * speed + 1.5 * acceleration,
      6 * distance - 3 * speed - 0.5 * acceleration,
    ]
    this.goal = goal
    this.elapsed = 0
  }

  // Call this every frame, returns the new value
  update(delta: number) {
    this.elapsed = Math.min(this.elapsed + delta, this.duration)
    const progress = this.elapsed / this.duration

    this.value = progress < 1
      ? this.curve.reduceRight((sum, part) => sum * progress + part, 0)
      : this.goal

    return this.value
  }
}
