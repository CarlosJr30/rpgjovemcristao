import * as T from 'three';
import { expect, test } from 'vitest';
import { DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import { buildCreationDaysWorld } from './creation-days-world';

test('Day 5 reveals aquatic life before the birds and completes both observation bands', () => {
  const world = buildCreationDaysWorld(
    5,
    [{ id: 'creation-day-5-marker-1', label: 'Marco da vida', symbol: '≈', point: { x: 72, y: 50 } }],
    DEFAULT_APPEARANCE,
    undefined,
    true,
  );
  const aquatic = world.scene.getObjectByName('creation-day-5-aquatic-life')!.children[0] as T.Group;
  const aerial = world.scene.getObjectByName('creation-day-5-aerial-life')!.children[0] as T.Group;
  const water = world.scene.children.find(
    (object): object is T.Mesh<T.BufferGeometry, T.ShaderMaterial> =>
      object instanceof T.Mesh && object.material instanceof T.ShaderMaterial &&
      Boolean(object.material.uniforms.water),
  )!;

  world.update(0, 0);
  expect(aquatic.scale.x).toBeCloseTo(.015);
  expect(aerial.scale.x).toBeCloseTo(.015);
  world.update(1, .34);
  expect(aquatic.scale.x).toBeGreaterThan(.015);
  expect(aerial.scale.x).toBeCloseTo(.015);
  world.update(2, .72);
  expect(aquatic.scale.x).toBeCloseTo(1);
  expect(aerial.scale.x).toBeGreaterThan(.015);
  expect(aerial.scale.x).toBeLessThan(1);
  world.update(3, 1);
  expect(aquatic.scale.x).toBeCloseTo(1);
  expect(aerial.scale.x).toBeCloseTo(1);
  expect(water.position.y).toBeGreaterThan(-.16);
  world.dispose();
});

test('Day 6 reveals terrestrial animals before the humanity tableau and warms the scene', () => {
  const world = buildCreationDaysWorld(
    6,
    [{ id: 'creation-day-6-marker-1', label: 'Marco da humanidade', symbol: '◇', point: { x: 72, y: 50 } }],
    DEFAULT_APPEARANCE,
    undefined,
    true,
  );
  const animals = world.scene.getObjectByName('creation-day-6-terrestrial-life')!.children[0] as T.Group;
  const tableau = world.scene.getObjectByName('creation-day-6-humanity-tableau')!.children[0] as T.Group;
  const sky = world.scene.background as T.Color;
  const startingSky = sky.clone();
  const fog = world.scene.fog as T.FogExp2;
  const startingFog = fog.color.clone();

  world.update(0, 0);
  expect(animals.scale.x).toBeCloseTo(.015);
  expect(tableau.scale.x).toBeCloseTo(.015 * 1.16);
  world.update(1, .45);
  expect(animals.scale.x).toBeGreaterThan(.015);
  expect(tableau.scale.x).toBeCloseTo(.015 * 1.16);
  world.update(2, .74);
  expect(animals.scale.x).toBeCloseTo(1);
  expect(tableau.scale.x).toBeGreaterThan(.015);
  expect(tableau.scale.x).toBeLessThan(1.16);
  world.update(3, 1);
  expect(tableau.scale.x).toBeCloseTo(1.16);
  expect(sky.getHexString()).not.toBe(startingSky.getHexString());
  expect(fog.color.getHexString()).not.toBe(startingFog.getHexString());
  world.dispose();
});
