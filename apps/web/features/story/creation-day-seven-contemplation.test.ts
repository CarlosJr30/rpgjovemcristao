import * as T from 'three';
import { expect, test } from 'vitest';
import { DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import { buildCreationDaysWorld } from './creation-days-world';

test('Day 7 settles into a softer, warmer atmosphere during the existing observation', () => {
  const world = buildCreationDaysWorld(
    7,
    [{ id: 'creation-day-7-marker-1', label: 'Marco do descanso', symbol: '✺', point: { x: 72, y: 50 } }],
    DEFAULT_APPEARANCE,
    undefined,
    true,
  );
  const sky = world.scene.background as T.Color;
  const originalSky = sky.clone();
  const ambient = world.scene.children.find((object): object is T.HemisphereLight => object instanceof T.HemisphereLight)!;
  const sun = world.scene.children.find((object): object is T.DirectionalLight => object instanceof T.DirectionalLight)!;
  const initialAmbient = ambient.intensity;
  const initialSun = sun.intensity;

  world.update(0, 0);
  expect(sky.getHexString()).toBe(originalSky.getHexString());
  world.update(1, .5);
  expect(sky.getHexString()).not.toBe(originalSky.getHexString());
  expect(ambient.intensity).toBeGreaterThan(initialAmbient);
  expect(sun.intensity).toBeLessThan(initialSun);
  world.update(2, 1);
  expect(sky.getHexString()).toBe('c3d2c6');
  world.dispose();
});
