// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { renderers, movementCalls } = vi.hoisted(() => ({
  renderers: [] as Array<{ loop?: (now: number) => void; renderedCamera?: unknown }>,
  movementCalls: [] as Array<{ dx: number; multiplier: number }>,
}));

vi.mock('three', async () => {
  const T = await vi.importActual<typeof import('three')>('three');
  class TestRenderer {
    domElement = document.createElement('canvas');
    shadowMap = { enabled: false, type: 0 };
    loop?: (now: number) => void;
    constructor() {
      this.domElement.setPointerCapture = () => {};
      this.domElement.hasPointerCapture = () => true;
      this.domElement.releasePointerCapture = () => {};
      this.domElement.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 800, bottom: 500, width: 800, height: 500, toJSON: () => ({}) });
      renderers.push(this);
    }
    setPixelRatio() {}
    setSize() {}
    setAnimationLoop(loop?: (now: number) => void) { this.loop = loop; }
    render(_scene: unknown, camera: unknown) { renderers[renderers.length - 1]!.renderedCamera = camera; }
    dispose() {}
    forceContextLoss() {}
  }
  return { ...T, WebGLRenderer: TestRenderer };
});

vi.mock('./creation-days-world', async () => {
  const T = await vi.importActual<typeof import('three')>('three');
  const position = new T.Vector3();
  const markerPosition = new T.Vector3(1.6, 0, 0);
  return {
    CREATION_DAY_SCENES: { 2: { source: 'Gênesis 1:6–8' } },
    buildCreationDaysWorld: () => ({
      scene: new T.Scene(),
      avatar: { position, rotation: new T.Euler() },
      markerGroups: [{ id: 'firmamento', position: markerPosition }],
      legs: [], arms: [], torso: { position: new T.Vector3(), rotation: new T.Euler() },
      cloak: { rotation: new T.Euler() }, update() {}, dispose() {},
    }),
    walkCreationWorld: (x: number, z: number, dx: number, dz: number, dt: number, multiplier = 1) => {
      movementCalls.push({ dx, multiplier });
      return { x: x + dx * dt * 2.5 * multiplier, z: z + dz * dt * 2.5 * multiplier };
    },
  };
});

import CreationDays3D from './creation-days-3d';

const props = {
  dayNumber: 2 as const, title: 'Firmamento', reference: 'Gênesis 1:6–8',
  markers: [{ id: 'firmamento', label: 'Firmamento', symbol: '☁', point: { x: 50, y: 50 } }],
  appearance: {} as never, completedMarkers: [] as string[], observedMarkerIds: [] as string[],
  onObserveMarker: vi.fn(), onCompleteMarker: vi.fn(), onUnavailable: vi.fn(),
};

function frame(now = performance.now() + 50) {
  const renderer = renderers.at(-1)!;
  act(() => renderer.loop?.(now));
}

function pointer(type: string, canvas: HTMLCanvasElement, values: Record<string, number | string>) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
  fireEvent(canvas, event);
}

beforeEach(() => {
  renderers.length = 0;
  movementCalls.length = 0;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: query.includes('prefers-reduced-motion') ? false : false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }));
  window.ResizeObserver = class {
    constructor(private readonly callback: ResizeObserverCallback) {}
    observe() { this.callback([], this as unknown as ResizeObserver); }
    disconnect() {}
    unobserve() {}
  };
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 800 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 500 });
});

afterEach(() => cleanup());

test('after natural observation, movement, Shift sprint and mouse orbit work again', () => {
  const view = render(<CreationDays3D {...props} />);
  const viewport = screen.getByRole('group', { name: 'Exploração 3D do Dia 2' });
  frame();
  fireEvent.keyDown(viewport, { key: 'd' });
  frame(performance.now() + 100);
  fireEvent.keyUp(viewport, { key: 'd' });
  expect(movementCalls.some(({ dx }) => dx > 0)).toBe(true);

  const trigger = screen.getByRole('button', { name: 'Observar marco · E' });
  trigger.focus();
  fireEvent.click(trigger);
  expect(screen.getByText('Observe a sequência bíblica.')).toBeInTheDocument();
  expect(document.activeElement).toBe(document.body);

  frame(performance.now() + 8_000);
  expect(props.onCompleteMarker).toHaveBeenCalledWith('firmamento');
  expect(document.activeElement).toBe(viewport);

  const position = (renderers.at(-1) as { renderedCamera: { position: { x: number; z: number } } }).renderedCamera.position;
  const cameraBeforeOrbit = { x: position.x, z: position.z };
  fireEvent.keyDown(viewport, { key: 'd' });
  frame(performance.now() + 50);
  fireEvent.keyUp(viewport, { key: 'd' });
  expect(movementCalls.at(-1)?.dx).toBeGreaterThan(0);

  fireEvent.keyDown(viewport, { key: 'Shift' });
  fireEvent.keyDown(viewport, { key: 'd' });
  for (let index = 0; index < 8; index += 1) frame(performance.now() + 50 + index * 50);
  fireEvent.keyUp(viewport, { key: 'd' });
  fireEvent.keyUp(viewport, { key: 'Shift' });
  expect(movementCalls.slice(-8).some(({ multiplier }) => multiplier > 1)).toBe(true);
  const canvas = view.container.querySelector('canvas')!;
  pointer('pointerdown', canvas, { pointerId: 1, button: 0, clientX: 100, clientY: 100, pointerType: 'mouse' });
  pointer('pointermove', canvas, { pointerId: 1, button: 0, clientX: 260, clientY: 100, pointerType: 'mouse' });
  pointer('pointerup', canvas, { pointerId: 1, button: 0, clientX: 260, clientY: 100, pointerType: 'mouse' });
  frame(performance.now() + 100);
  expect(position.x).not.toBeCloseTo(cameraBeforeOrbit.x, 2);
  expect(props.onCompleteMarker).toHaveBeenCalledTimes(1);
});

test.each(['Escape', 'Pular observação'])('cancelling with %s restores controls without completing the marker', (action) => {
  render(<CreationDays3D {...props} requestedMarker={{ id: 'firmamento', nonce: 1 }} />);
  frame();
  const next = screen.getByRole('button', { name: 'Continuar sequência' });
  next.focus();
  if (action === 'Escape') fireEvent.keyDown(next, { key: 'Escape' });
  else fireEvent.click(screen.getByRole('button', { name: action }));
  const viewport = screen.getByRole('group', { name: 'Exploração 3D do Dia 2' });
  expect(document.activeElement).toBe(viewport);
  expect(props.onCompleteMarker).not.toHaveBeenCalled();
  fireEvent.keyDown(viewport, { key: 'd' });
  frame(performance.now() + 100);
  fireEvent.keyUp(viewport, { key: 'd' });
  expect(movementCalls.at(-1)?.dx).toBeGreaterThan(0);
});
