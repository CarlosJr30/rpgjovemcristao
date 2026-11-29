import * as T from 'three';
import { expect, test } from 'vitest';
import { DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import { buildCreationDaysWorld } from './creation-days-world';
import { buildDayOneWorld } from './creation-day-one-world';

test('Day 1 starts dark and its existing light sequence reaches the illuminated state', () => {
  const world = buildDayOneWorld(DEFAULT_APPEARANCE, undefined, true);
  let atmosphere: T.ShaderMaterial | undefined;
  world.scene.traverse((object) => {
    if (!(object instanceof T.Mesh) || !(object.material instanceof T.ShaderMaterial)) return;
    if (object.material.uniforms.eclipse) atmosphere = object.material;
  });

  expect(atmosphere?.uniforms.eclipse.value).toBe(1);
  expect(atmosphere?.uniforms.light.value).toBe(0);
  world.illuminate(1);
  expect(atmosphere?.uniforms.eclipse.value).toBe(0);
  expect(atmosphere?.uniforms.light.value).toBe(1);
  world.dispose();
});

test('Day 2 separates the existing water and raises the firmament during its cinematic', () => {
  const world = buildCreationDaysWorld(
    2,
    [{
      id: 'creation-day-2-marker-1',
      label: 'Marco do céu',
      symbol: '✦',
      point: { x: 50, y: 50 },
    }],
    DEFAULT_APPEARANCE,
    undefined,
    true,
  );
  let sky: T.ShaderMaterial | undefined;
  let waterSurface: T.Mesh | undefined;
  world.scene.traverse((object) => {
    if (!(object instanceof T.Mesh) || !(object.material instanceof T.ShaderMaterial)) return;
    if (object.material.uniforms.phase) sky = object.material;
    if (object.material.uniforms.water) waterSurface = object;
  });

  expect(sky?.uniforms.phase.value).toBe(0);
  expect(waterSurface?.position.y).toBeCloseTo(0.12);
  world.update(1, 0.5);
  expect(sky?.uniforms.phase.value).toBeGreaterThan(0);
  expect(sky?.uniforms.phase.value).toBeLessThan(1);
  expect(waterSurface!.position.y).toBeLessThan(0.12);
  world.update(2, 1);
  expect(sky?.uniforms.phase.value).toBe(1);
  expect(waterSurface?.position.y).toBeCloseTo(-0.16);
  world.dispose();
});
