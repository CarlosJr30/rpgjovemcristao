import * as T from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { gameAudio } from '../journey/audio/audio-manager';
import { DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import { CreationAvatarMotion } from './creation-avatar-motion';
import { CreationCamera } from './creation-camera';
import { CreationCinematics } from './creation-cinematics';
import { createDayOnePresentation, DAY_ONE_CINEMATIC } from './creation-day-one-cinematic';
import { buildDayOneWorld, LIGHT_MARKER_Z } from './creation-day-one-world';

const cleanups: Array<() => void> = [];
afterEach(() => {
  cleanups.splice(0).forEach((dispose) => dispose());
  vi.restoreAllMocks();
});

function pilot(reduced = false) {
  const world = buildDayOneWorld(DEFAULT_APPEARANCE, undefined, true);
  world.avatar.position.set(0.5, 0, LIGHT_MARKER_Z + 2);
  world.avatar.rotation.y = Math.PI;
  const camera = new T.PerspectiveCamera();
  camera.position.set(0, 3.3, -5.5);
  const orbit = new CreationCamera(camera, [], 5.7, new T.Vector3(0, 1.3, -13));
  orbit.orbit(40, 10);
  orbit.follow(world.avatar.position, 1);
  const explorationPose = camera.position.clone();
  const motion = new CreationAvatarMotion(world.torso, world.arms, world.legs, world.cloak);
  const engine = new CreationCinematics();
  const presentation = createDayOnePresentation(world, orbit, motion, reduced);
  const end = vi.fn();
  const restore = vi.spyOn(presentation, 'restore');
  const effect = vi.spyOn(gameAudio, 'playEffect').mockImplementation(() => {});
  const ambient = world.scene.children.find((object) => object instanceof T.HemisphereLight) as T.HemisphereLight;
  const initialLight = ambient.intensity;
  cleanups.push(() => { engine.cancel(false); world.dispose(); });
  expect(engine.start(DAY_ONE_CINEMATIC, { ...presentation, end }, false, 0.8)).toBe(true);
  const advance = (seconds: number) => {
    for (let frame = 0; frame < seconds * 20; frame++) engine.tick(0.05);
  };
  return { engine, world, camera, explorationPose, ambient, initialLight, end, restore, effect, advance };
}

test('Day 1 shares time across captions, pose, camera and lighting, then returns to exploration once', () => {
  const p = pilot();
  const avatarPosition = p.world.avatar.position.clone();
  p.advance(0.5);
  expect(p.world.arms[1].rotation.x).toBeGreaterThan(0.25);
  expect(p.world.avatar.rotation.y).not.toBe(Math.PI);
  p.engine.setPaused(true);
  const pausedCamera = p.camera.position.clone();
  const pauseLight = p.ambient.intensity;
  p.engine.setSuspended(true);
  p.advance(4);
  p.engine.setSuspended(false);
  expect(p.engine.state).toBe('paused');
  expect(p.camera.position.equals(pausedCamera)).toBe(true);
  expect(p.ambient.intensity).toBe(pauseLight);
  expect(p.engine.captionIndex).toBe(0);
  p.engine.setPaused(false);
  p.advance(2);
  expect(p.engine.captionIndex).toBe(1);
  expect(p.effect).toHaveBeenCalledExactlyOnceWith('pickup_light');
  expect(p.camera.position.equals(p.explorationPose)).toBe(false);
  expect(p.ambient.intensity).toBeGreaterThan(p.initialLight);
  p.advance(6.5);
  expect(p.engine.state).toBe('exploring');
  expect(p.camera.position.distanceTo(p.explorationPose)).toBeLessThan(0.00001);
  expect(p.world.avatar.position.equals(avatarPosition)).toBe(true);
  expect(p.end).toHaveBeenCalledExactlyOnceWith('finished');
});

test('reduced motion retains caption timing and skip restores darkness without firing later cues', () => {
  const p = pilot(true);
  p.advance(0.5);
  expect(p.engine.captionIndex).toBe(0);
  expect(p.camera.position.equals(p.explorationPose)).toBe(true);
  p.engine.skip();
  p.advance(0.1);
  expect(p.ambient.intensity).toBe(p.initialLight);
  expect(p.effect).not.toHaveBeenCalled();
  expect(p.end).toHaveBeenCalledExactlyOnceWith('skipped');
});

test('cancelling during a return restores immediately and silent teardown discards the result', () => {
  const p = pilot();
  p.advance(3);
  p.engine.skip();
  p.advance(0.2);
  expect(p.engine.state).toBe('restoring');
  p.engine.cancel(false);
  p.advance(3);
  expect(p.engine.state).toBe('exploring');
  expect(p.restore).toHaveBeenLastCalledWith(1, 'cancelled');
  expect(p.ambient.intensity).toBe(p.initialLight);
  expect(p.end).not.toHaveBeenCalled();
});
