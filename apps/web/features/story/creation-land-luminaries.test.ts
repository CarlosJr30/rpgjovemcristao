import * as T from 'three';
import { expect, test } from 'vitest';
import { DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import { buildCreationDaysWorld } from './creation-days-world';

test('Day 3 reveals the existing ground and vegetation over the observation sequence', () => {
  const world = buildCreationDaysWorld(
    3,
    [
      { id: 'creation-day-3-marker-1', label: 'Terra', symbol: '✦', point: { x: 30, y: 50 } },
      { id: 'creation-day-3-marker-2', label: 'Mares', symbol: '≈', point: { x: 50, y: 50 } },
      { id: 'creation-day-3-marker-3', label: 'Vegetação', symbol: '❧', point: { x: 70, y: 50 } },
    ],
    DEFAULT_APPEARANCE,
    undefined,
    true,
  );
  const ground = world.scene.getObjectByName('creation-day-3-ground') as T.Mesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >;
  const groves = world.scene.getObjectByName('creation-day-3-groves')!;
  const youngPlants = world.scene.getObjectByName('creation-day-3-young-plants')!;

  world.update(0, 0);
  const initialWater = world.scene.children.find(
    (object): object is T.Mesh<T.BufferGeometry, T.ShaderMaterial> =>
      object instanceof T.Mesh && object.material instanceof T.ShaderMaterial &&
      Boolean(object.material.uniforms.water),
  )!;
  expect(ground.material.color.getHexString()).toBe('728891');
  expect(groves.scale.y).toBeCloseTo(.08);
  expect(youngPlants.scale.y).toBeCloseTo(.04);

  world.update(1, .5);
  expect(ground.material.color.r).toBeGreaterThan(new T.Color('#728891').r);
  expect(groves.scale.y).toBeGreaterThan(.08);
  expect(groves.scale.y).toBeLessThan(1);
  expect(initialWater.position.y).toBeLessThan(-.05);

  world.update(2, 1);
  expect(ground.material.color.getHexString()).toBe('ffffff');
  expect(groves.scale.y).toBeCloseTo(1);
  expect(youngPlants.scale.y).toBeCloseTo(1);
  world.dispose();
});

test('Day 4 reveals the existing sun, moon, and stars through a steady day-to-night cycle', () => {
  const world = buildCreationDaysWorld(
    4,
    [{ id: 'creation-day-4-marker-1', label: 'Marco dos luminares', symbol: '☼', point: { x: 50, y: 50 } }],
    DEFAULT_APPEARANCE,
    undefined,
    true,
  );
  const luminaries = world.scene.getObjectByName('creation-day-4-luminaries')!;
  const sun = world.scene.getObjectByName('creation-day-4-sun');
  const moon = world.scene.getObjectByName('creation-day-4-moon');
  const stars = world.scene.getObjectByName('creation-day-4-stars') as T.Points<
    T.BufferGeometry,
    T.PointsMaterial
  >;
  let sky: T.ShaderMaterial | undefined;
  world.scene.traverse((object) => {
    if (object instanceof T.Mesh && object.material instanceof T.ShaderMaterial && object.material.uniforms.night)
      sky = object.material;
  });

  expect(sun).toBeDefined();
  expect(moon).toBeDefined();
  world.update(0, 0);
  const initialScale = luminaries.scale.x;
  const initialStars = stars.material.opacity;
  expect(initialScale).toBeCloseTo(.08);
  expect(sky?.uniforms.night.value).toBe(0);

  world.update(1, .72);
  expect(luminaries.scale.x).toBeGreaterThan(initialScale);
  expect(sky?.uniforms.night.value).toBeGreaterThan(0);
  expect(sky?.uniforms.night.value).toBeLessThan(1);
  expect(stars.material.opacity).toBeGreaterThan(initialStars);

  world.update(2, 1);
  expect(sky?.uniforms.night.value).toBe(1);
  expect(stars.material.opacity).toBeGreaterThan(.8);
  world.dispose();
});
