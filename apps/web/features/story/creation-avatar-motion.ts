import * as T from 'three';
import type { CreationMovementMode } from './creation-movement';

export class CreationAvatarMotion {
  private stride = 0;
  private elapsed = 0;
  private walkBlend = 0;
  private runBlend = 0;
  private interactionElapsed = 0;
  private interacting = false;

  constructor(
    private readonly torso: T.Group,
    private readonly arms: T.Group[],
    private readonly legs: T.Group[],
    private readonly cloak: T.Mesh,
  ) {}

  update(mode: CreationMovementMode, dt: number, reducedMotion: boolean, interactionTime?: number) {
    this.elapsed += dt;
    const moving = mode === 'walk' || mode === 'run';
    const nextInteraction = mode === 'interact';
    if (nextInteraction && !this.interacting) this.interactionElapsed = 0;
    this.interacting = nextInteraction;
    if (nextInteraction) this.interactionElapsed = interactionTime ?? this.interactionElapsed + dt;

    this.walkBlend = T.MathUtils.damp(this.walkBlend, moving ? 1 : 0, 11, dt);
    this.runBlend = T.MathUtils.damp(this.runBlend, mode === 'run' ? 1 : 0, 9, dt);
    if (this.walkBlend > 0.01) this.stride += dt * (11.2 + this.runBlend * 5.2);

    const interactionIn = T.MathUtils.smoothstep(this.interactionElapsed, 0.04, 0.2);
    const interactionOut = 1 - T.MathUtils.smoothstep(this.interactionElapsed, 0.55, 1.05);
    const gesture = reducedMotion || !nextInteraction ? 0 : interactionIn * interactionOut;
    const gaitScale = reducedMotion ? 0.18 : 1;
    const legSwing = this.walkBlend * (0.39 + this.runBlend * 0.13) * gaitScale;
    const armSwing = this.walkBlend * (0.27 + this.runBlend * 0.1) * gaitScale;

    this.legs.forEach((leg, index) => {
      leg.rotation.x = Math.sin(this.stride + index * Math.PI) * legSwing;
      this.arms[index]!.rotation.x =
        -Math.sin(this.stride + index * Math.PI) * armSwing +
        gesture * (index === 1 ? 0.5 : 0.08);
    });

    const idleBreath = reducedMotion ? 0 : Math.sin(this.elapsed * 2.5) * 0.014;
    const locomotionBob = reducedMotion
      ? 0
      : Math.abs(Math.sin(this.stride * 2)) * this.walkBlend * (0.019 + this.runBlend * 0.009);
    this.torso.position.y = idleBreath * (1 - this.walkBlend) + locomotionBob;
    this.torso.rotation.x = -this.runBlend * 0.095 + gesture * 0.035;
    this.cloak.rotation.x = 0.14 +
      this.walkBlend * (0.075 + Math.sin(this.stride) * 0.025) +
      this.runBlend * Math.sin(this.stride * 0.55) * 0.04;
    this.cloak.rotation.z = reducedMotion
      ? 0
      : Math.sin(this.stride * 0.5) * (0.018 * this.walkBlend + 0.045 * this.runBlend);
  }
}
