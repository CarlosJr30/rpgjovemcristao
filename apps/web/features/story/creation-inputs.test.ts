import * as T from 'three';
import { describe, expect, test } from 'vitest';
import { CreationCamera } from './creation-camera';
import { CreationMovementController } from './creation-movement';
import { walkCreationWorld } from './creation-days-world';

describe('Creation exploration controls', () => {
  test('camera orbit changes the followed view smoothly', () => {
    const camera = new T.PerspectiveCamera(46, 1, 0.1, 100);
    const controller = new CreationCamera(camera, [], 5.5, new T.Vector3(0, 1.3, 4.8));
    const traveler = new T.Vector3(0, 0, 8);

    controller.follow(traveler, 0.05);
    const beforeOrbit = camera.position.clone();
    controller.orbit(90, 0);
    for (let frame = 0; frame < 24; frame += 1) controller.follow(traveler, 0.05);

    expect(camera.position.x).not.toBeCloseTo(beforeOrbit.x, 2);
    expect(camera.position.distanceTo(traveler)).toBeGreaterThan(4);
    expect(camera.position.distanceTo(traveler)).toBeLessThan(7);
  });

  test('Shift selects sprint only with direction and increases shared world speed', () => {
    const movement = new CreationMovementController();
    expect(movement.update(1, 0, true, false, true, 0.05).mode).toBe('run');
    expect(movement.update(0, 0, true, false, true, 0.05).mode).toBe('idle');
    expect(movement.update(1, 0, true, true, false, 0.05).mode).toBe('interact');

    const walk = walkCreationWorld(0, 0, 1, 0, 0.05);
    const sprint = walkCreationWorld(0, 0, 1, 0, 0.05, 1.45);
    expect(sprint.x).toBeGreaterThan(walk.x);
    expect(sprint.x).toBeCloseTo(walk.x * 1.45, 5);
  });
});
