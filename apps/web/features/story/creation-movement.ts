import * as T from 'three';
import { walkDayOne } from './creation-day-one-world';

export type CreationMovementMode = 'idle' | 'walk' | 'run' | 'interact';

export const CREATION_RUN_MULTIPLIER = 1.45;

export class CreationMovementController {
  private runBlend = 0;

  update(
    dx: number,
    dz: number,
    runRequested: boolean,
    interacting: boolean,
    movementEnabled: boolean,
    dt: number,
  ) {
    const mode = resolveCreationMovementMode(dx, dz, runRequested, interacting, movementEnabled);
    this.runBlend = T.MathUtils.damp(this.runBlend, mode === 'run' ? 1 : 0, 9, dt);
    return {
      mode,
      speedMultiplier: 1 + (CREATION_RUN_MULTIPLIER - 1) * this.runBlend,
    };
  }
}

export function resolveCreationMovementMode(
  dx: number,
  dz: number,
  runRequested: boolean,
  interacting: boolean,
  movementEnabled: boolean,
): CreationMovementMode {
  if (interacting) return 'interact';
  if (!movementEnabled || (dx === 0 && dz === 0)) return 'idle';
  return runRequested ? 'run' : 'walk';
}

export function moveCreationTraveler(
  x: number,
  z: number,
  dx: number,
  dz: number,
  dt: number,
  speedMultiplier: number,
) {
  return walkDayOne(x, z, dx, dz, dt, speedMultiplier);
}
