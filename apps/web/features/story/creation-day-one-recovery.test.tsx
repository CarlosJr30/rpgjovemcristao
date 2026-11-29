// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import CreationDayOne from './creation-day-one';
import { buildDayOneWorld, LIGHT_MARKER_Z } from './creation-day-one-world';

const graphics = vi.hoisted(() => ({ frame: null as ((now: number) => void) | null }));

vi.mock('three', async (importOriginal) => ({
  ...await importOriginal<typeof import('three')>(),
  WebGLRenderer: class {
    domElement = document.createElement('canvas');
    shadowMap = {};
    setSize() {}
    setPixelRatio() {}
    dispose() {}
    forceContextLoss() {}
    render() {}
    setAnimationLoop(frame: typeof graphics.frame) { graphics.frame = frame; }
  },
}));

vi.mock('./creation-day-one-world', async (importOriginal) => {
  const real = await importOriginal<typeof import('./creation-day-one-world')>();
  return { ...real, buildDayOneWorld: vi.fn(real.buildDayOneWorld) };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('Day 1 returns controls after skip, cancel, renderer restart and a legitimate visit', () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(640);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(480);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const onObservationEnd = vi.fn();
  const onUnavailable = vi.fn();
  const props = { onObservationEnd, onUnavailable, onObserveMarker: vi.fn() };
  const view = render(<CreationDayOne {...props} appearance={DEFAULT_APPEARANCE} completed={false} />);
  const viewport = screen.getByRole('group', { name: 'Exploração 3D do Dia 1' });
  let now = 50;
  const advance = (frames: number) => act(() => {
    for (let i = 0; i < frames; i++) {
      graphics.frame?.(now);
      now += 50;
    }
  });
  const moveToMarker = () => {
    const { avatar } = vi.mocked(buildDayOneWorld).mock.results.at(-1)!.value;
    avatar.position.z = LIGHT_MARKER_Z + 1;
    advance(1);
    return avatar;
  };
  const interact = () => {
    fireEvent.keyDown(viewport, { key: 'e' });
    fireEvent.keyUp(viewport, { key: 'e' });
  };
  advance(1);
  fireEvent.click(screen.getByRole('button', { name: 'Pular abertura' }));
  moveToMarker();
  interact();
  interact();
  fireEvent.click(screen.getByRole('button', { name: 'Pular apresentação' }));
  advance(2);
  expect(onObservationEnd.mock.calls).toEqual([['skipped']]);
  expect(viewport).toHaveAttribute('data-presenting', 'false');

  interact();
  fireEvent.keyDown(viewport, { key: 'Escape' });
  advance(2);
  expect(onObservationEnd.mock.calls).toEqual([['skipped'], ['cancelled']]);
  expect(viewport).toHaveAttribute('data-presenting', 'false');

  interact();
  const appearance = { ...DEFAULT_APPEARANCE };
  view.rerender(<CreationDayOne {...props} appearance={appearance} completed={false} />);
  advance(2);
  expect(viewport).toHaveAttribute('data-presenting', 'false');
  expect(onObservationEnd).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('button', { name: /Observar o marco/ })).not.toBeInTheDocument();
  const avatar = moveToMarker();
  interact();
  advance(180);
  expect(onObservationEnd.mock.calls).toEqual([['skipped'], ['cancelled'], ['finished']]);

  view.rerender(<CreationDayOne {...props} appearance={appearance} completed />);
  const markerZ = avatar.position.z;
  fireEvent.keyDown(viewport, { key: 's' });
  advance(12);
  fireEvent.keyUp(viewport, { key: 's' });
  expect(avatar.position.z).toBeGreaterThan(markerZ);
  expect(viewport).toHaveAttribute('data-presenting', 'false');
  expect(onUnavailable).not.toHaveBeenCalled();
});
