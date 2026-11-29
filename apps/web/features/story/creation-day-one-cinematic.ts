import * as T from 'three';
import type { CreationAvatarMotion } from './creation-avatar-motion';
import type { CreationCamera } from './creation-camera';
import type { CinematicResult, CinematicSequence } from './creation-cinematics';
import { LIGHT_MARKER_Z, type buildDayOneWorld } from './creation-day-one-world';
import { DAY_ONE_LIGHT_NARRATION } from './creation-narration';

const lightCue = DAY_ONE_LIGHT_NARRATION.captions[1].start;

export const DAY_ONE_CINEMATIC: CinematicSequence = {
  ...DAY_ONE_LIGHT_NARRATION,
  effects: [{ at: lightCue, effect: 'pickup_light' }],
};

export function createDayOnePresentation(
  world: ReturnType<typeof buildDayOneWorld>,
  camera: CreationCamera,
  motion: CreationAvatarMotion,
  reduced: boolean,
) {
  const shot = new T.CubicBezierCurve3(
    new T.Vector3(0.2, 3.1, -5.2),
    new T.Vector3(6.8, 4.8, -8.2),
    new T.Vector3(8.6, 7.6, -11.4),
    new T.Vector3(3.4, 6.5, -12),
  );
  const position = new T.Vector3();
  const target = new T.Vector3();
  const sweepPosition = new T.Vector3();
  const sweepTarget = new T.Vector3();
  let returnCamera: ReturnType<CreationCamera['capturePresentationReturn']> | undefined;
  let light = 0;
  let exitLight: number | undefined;

  return {
    returnSeconds: reduced ? 0 : 0.55,
    prepare() {
      if (!reduced) returnCamera = camera.capturePresentationReturn();
    },
    frame(time: number, dt: number) {
      const actor = world.avatar.position;
      const facing = Math.atan2(actor.x, actor.z - LIGHT_MARKER_Z);
      const angle = facing - world.avatar.rotation.y;
      const turn = reduced ? 1 : 1 - Math.exp(-dt * 7);
      world.avatar.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * turn;
      motion.update('interact', dt, reduced, time);

      const progress = time / DAY_ONE_CINEMATIC.duration;
      light = reduced ? Number(time >= lightCue) :
        0.19 * Math.min(time / lightCue, 1) + 0.81 * T.MathUtils.smoothstep(time, lightCue, 6.8);
      world.illuminate(light);
      if (reduced) return;
      const sweep = T.MathUtils.smoothstep(progress, 0.08, 0.9);
      const weight = T.MathUtils.smoothstep(progress, 0, 0.27);
      position.set(actor.x * 0.9 + 0.46, 3.1, actor.z + 5.4)
        .lerp(shot.getPoint(sweep, sweepPosition), weight);
      target.set(actor.x * 0.84, 1.26, actor.z - 3.7)
        .lerp(sweepTarget.set(-2.2 - sweep * 2.8, 2.7 + sweep * 0.7, -24 - sweep * 3), weight);
      camera.present(position, target, dt);
    },
    restore(progress: number, result: CinematicResult) {
      returnCamera?.(progress);
      exitLight ??= light;
      // Only a normally finished observation leaves the existing world lit.
      world.illuminate(T.MathUtils.lerp(exitLight, result === 'finished' ? 1 : 0, progress));
    },
  };
}
