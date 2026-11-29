'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import * as T from 'three';
import type { Appearance, AvatarConfig } from '../journey/domain/traveler';
import { CreationAvatarMotion } from './creation-avatar-motion';
import { CreationCamera } from './creation-camera';
import {
  buildDayOneWorld, LIGHT_MARKER_Z, SEPARATION_SECONDS,
} from './creation-day-one-world';
import { CreationMovementController, moveCreationTraveler } from './creation-movement';
import css from './creation-day-one.module.css';

const directions = [
  { key: 'arrowup', symbol: '↑', label: 'Avançar' },
  { key: 'arrowleft', symbol: '←', label: 'Mover à esquerda' },
  { key: 'arrowdown', symbol: '↓', label: 'Recuar' },
  { key: 'arrowright', symbol: '→', label: 'Mover à direita' },
] as const;
const movement = new Set(['w', 'a', 's', 'd', ...directions.map(({ key }) => key)]);
const captions = [
  'O relato começa em trevas.',
  'Deus diz que haja luz. A luz aparece.',
  'Deus separa a luz das trevas e as chama Dia e Noite.',
];

export default function CreationDayOne({
  appearance, identity, playing, completed, onObserveMarker, onStart, onComplete, onUnavailable,
}: {
  appearance: Appearance;
  identity?: AvatarConfig;
  playing: boolean;
  completed: boolean;
  onObserveMarker: () => void;
  onStart: () => void;
  onComplete: () => void;
  onUnavailable: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const keys = useRef(new Set<string>());
  const touches = useRef(new Map<number, string>());
  const interactionHeld = useRef(false);
  const cameraControl = useRef<CreationCamera | null>(null);
  const [mobileRunning, setMobileRunning] = useState(false);
  const [near, setNear] = useState(false);
  const [caption, setCaption] = useState(0);
  const completeObservation = () => {
    onComplete();
    requestAnimationFrame(() => viewport.current?.focus({ preventScroll: true }));
  };
  const finish = useEffectEvent(completeObservation);
  const observe = useEffectEvent(onObserveMarker);
  const unavailable = useEffectEvent(onUnavailable);
  const phase = useEffectEvent(() => ({ playing, completed, mobileRunning }));
  const clearMovementInput = useCallback(() => {
    keys.current.clear();
    touches.current.clear();
  }, []);
  const clearInput = useCallback(() => {
    clearMovementInput();
    interactionHeld.current = false;
  }, [clearMovementInput]);

  useEffect(() => {
    const container = host.current!;
    let renderer: T.WebGLRenderer;
    try {
      const compact = window.matchMedia('(pointer: coarse), (max-width: 640px)').matches;
      renderer = new T.WebGLRenderer({ antialias: !compact, powerPreference: 'default' });
    } catch {
      unavailable();
      return;
    }
    const compact = window.matchMedia('(pointer: coarse), (max-width: 640px)').matches;
    const world = buildDayOneWorld(appearance, identity, compact);
    const avatarMotion = new CreationAvatarMotion(world.torso, world.arms, world.legs, world.cloak);
    const movementControl = new CreationMovementController();
    const pixelBudget = compact ? 860_000 : 2_073_600;
    const preferredRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.35 : 1.8);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.append(renderer.domElement);
    const camera = new T.PerspectiveCamera(49, 1, 0.1, 150);
    camera.position.set(0, 3.3, 13.5);
    const initialCameraFocus = new T.Vector3(0, 1.3, 5.75);
    camera.lookAt(initialCameraFocus);
    const thirdPersonCamera = new CreationCamera(
      camera,
      world.cameraOccluders,
      compact ? 6.05 : 5.7,
      initialCameraFocus,
    );
    cameraControl.current = thirdPersonCamera;
    const desired = new T.Vector3();
    const look = new T.Vector3();
    const sweepPosition = new T.Vector3();
    const sweepTarget = new T.Vector3();
    const shot = new T.CubicBezierCurve3(
      new T.Vector3(0.2, 3.1, -5.2),
      new T.Vector3(6.8, 4.8, -8.2),
      new T.Vector3(8.6, 7.6, -11.4),
      new T.Vector3(3.4, 6.5, -12),
    );
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let time = 0;
    let elapsed = 0;
    let last = 0;
    let close = false;
    let lastCaption = 0;
    let done = false;
    let lastLight = -1;
    let visible = false;
    let quality = 1;
    let frameTime = 16;
    let slowTime = 0;
    let dragPointer: number | null = null;
    let previousPointerX = 0;
    let previousPointerY = 0;
    function fitViewport() {
      const { clientWidth: width, clientHeight: height } = container;
      visible = width > 0 && height > 0;
      if (!visible) {
        clearInput();
        return;
      }
      camera.aspect = width / height;
      camera.fov = width < height ? 55 : 46;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(preferredRatio, Math.sqrt(pixelBudget / (width * height))) * quality);
      renderer.setSize(width, height, false);
    }
    const resize = new ResizeObserver(fitViewport);
    resize.observe(container);
    const lost = (event: Event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
      unavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.userSelect = 'none';
    const endCameraDrag = (event?: PointerEvent) => {
      if (event && dragPointer !== event.pointerId) return;
      if (dragPointer !== null && renderer.domElement.hasPointerCapture(dragPointer))
        renderer.domElement.releasePointerCapture(dragPointer);
      dragPointer = null;
      container.removeAttribute('data-orbiting');
    };
    const beginCameraDrag = (event: PointerEvent) => {
      if (event.target !== renderer.domElement || event.button !== 0) return;
      const bounds = renderer.domElement.getBoundingClientRect();
      if (event.pointerType === 'touch' && event.clientX < bounds.left + bounds.width * 0.48) return;
      dragPointer = event.pointerId;
      previousPointerX = event.clientX;
      previousPointerY = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
      container.dataset.orbiting = 'true';
      event.preventDefault();
    };
    const moveCameraDrag = (event: PointerEvent) => {
      if (dragPointer !== event.pointerId) return;
      thirdPersonCamera.orbit(event.clientX - previousPointerX, event.clientY - previousPointerY);
      previousPointerX = event.clientX;
      previousPointerY = event.clientY;
      event.preventDefault();
    };
    renderer.domElement.addEventListener('pointerdown', beginCameraDrag);
    renderer.domElement.addEventListener('pointermove', moveCameraDrag);
    renderer.domElement.addEventListener('pointerup', endCameraDrag);
    renderer.domElement.addEventListener('pointercancel', endCameraDrag);
    renderer.domElement.addEventListener('lostpointercapture', endCameraDrag);
    const clearCameraDrag = () => endCameraDrag();
    window.addEventListener('blur', clearCameraDrag);
    document.addEventListener('visibilitychange', clearCameraDrag);
    window.addEventListener('blur', clearInput);
    document.addEventListener('visibilitychange', clearInput);
    renderer.setAnimationLoop((now) => {
      if (!visible || document.hidden) {
        last = 0;
        return;
      }
      const frame = last === 0 ? 16 : now - last;
      const dt = last === 0 ? 0 : Math.min(frame / 1000, 0.05);
      last = now;
      time += dt;
      if (frame < 250) {
        frameTime += (frame - frameTime) * 0.05;
        slowTime = frameTime > 27 ? slowTime + dt : 0;
        if (slowTime > 2.1 && quality > 0.76) {
          quality = Math.max(0.76, quality - 0.12);
          slowTime = 0;
          fitViewport();
        }
      }
      const { playing, completed, mobileRunning } = phase();
      const actor = world.avatar.position;
      const sequenceDuration = reduced.matches ? 2.4 : SEPARATION_SECONDS;
      if (playing && !done) {
        elapsed += dt;
        const next = reduced.matches
          ? 2
          : elapsed >= 5 ? 2 : elapsed >= 2 ? 1 : 0;
        if (next !== lastCaption) {
          lastCaption = next;
          setCaption(next);
        }
        if (elapsed >= sequenceDuration) {
          done = true;
          finish();
        }
      }
      const lit = completed || (playing && reduced.matches)
        ? 1
        : Math.min(1, elapsed / SEPARATION_SECONDS);
      if (lit !== lastLight) {
        world.illuminate(lit);
        lastLight = lit;
      }
      world.updateAtmosphere(reduced.matches ? 0 : time);
      const held = [...touches.current.values()];
      const down = (key: string) => keys.current.has(key) || held.includes(key);
      const dx = Number(down('d') || down('arrowright')) - Number(down('a') || down('arrowleft'));
      const dz = Number(down('s') || down('arrowdown')) - Number(down('w') || down('arrowup'));
      const movementState = movementControl.update(
        dx,
        dz,
        down('shift') || mobileRunning,
        playing,
        !completed,
        dt,
      );
      const { mode } = movementState;
      const walking = mode === 'walk' || mode === 'run';
      if (walking) {
        const next = moveCreationTraveler(
          actor.x,
          actor.z,
          dx,
          dz,
          dt,
          movementState.speedMultiplier,
        );
        actor.set(next.x, 0, next.z);
        const facing = Math.atan2(-dx, -dz);
        const angle = facing - world.avatar.rotation.y;
        world.avatar.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 8));
      } else if (mode === 'interact') {
        const facing = Math.atan2(actor.x, actor.z - LIGHT_MARKER_Z);
        const angle = facing - world.avatar.rotation.y;
        world.avatar.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 7));
      }
      avatarMotion.update(mode, dt, reduced.matches);
      world.crystal.position.y = 1.28 + (reduced.matches ? 0 : Math.sin(time * 2.4) * 0.18);
      if (!reduced.matches) world.crystal.rotation.y = time * 0.72;
      const isNear = Math.hypot(actor.x, actor.z - LIGHT_MARKER_Z) < 2.6;
      if (isNear !== close) {
        close = isNear;
        setNear(close);
        if (close) observe();
      }
      desired.set(actor.x * 0.90 + 0.46, 3.1, actor.z + (compact ? 5.4 : 5.1));
      look.set(actor.x * 0.84, 1.26, actor.z - 3.7);
      if (playing && !reduced.matches) {
        const sweep = T.MathUtils.smoothstep(lit, 0.05, 0.94);
        const weight = T.MathUtils.smoothstep(lit, 0, 0.20) *
          (1 - T.MathUtils.smoothstep(lit, 0.86, 1));
        shot.getPoint(sweep, sweepPosition);
        sweepTarget.set(-2.2 - sweep * 2.8, 2.7 + sweep * 0.7, -24 - sweep * 3);
        desired.lerp(sweepPosition, weight);
        look.lerp(sweepTarget, weight);
      }
      if (playing && !reduced.matches) thirdPersonCamera.present(desired, look, dt);
      else thirdPersonCamera.follow(actor, dt);
      renderer.render(world.scene, camera);
      if (!container.dataset.ready) container.dataset.ready = 'true';
    });
    viewport.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('blur', clearInput);
      window.removeEventListener('blur', clearCameraDrag);
      document.removeEventListener('visibilitychange', clearInput);
      document.removeEventListener('visibilitychange', clearCameraDrag);
      resize.disconnect();
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      renderer.domElement.removeEventListener('pointerdown', beginCameraDrag);
      renderer.domElement.removeEventListener('pointermove', moveCameraDrag);
      renderer.domElement.removeEventListener('pointerup', endCameraDrag);
      renderer.domElement.removeEventListener('pointercancel', endCameraDrag);
      renderer.domElement.removeEventListener('lostpointercapture', endCameraDrag);
      endCameraDrag();
      cameraControl.current = null;
      world.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      delete container.dataset.ready;
    };
  }, [appearance, identity, clearInput]);

  return (
    <div
      className={css.scene}
      ref={viewport}
      tabIndex={0}
      role="group"
      aria-label="Exploração 3D do Dia 1"
      aria-describedby="creation-3d-controls"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) clearInput(); }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget &&
          (event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable="true"]')) return;
        const key = event.key.toLowerCase();
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (key === 'shift') {
          event.preventDefault();
          keys.current.add(key);
        } else if (movement.has(key)) {
          event.preventDefault();
          keys.current.add(key);
        } else if (event.target === event.currentTarget && !event.repeat && near &&
          !playing && !completed && !interactionHeld.current && (key === 'e' || key === 'enter')) {
          event.preventDefault();
          interactionHeld.current = true;
          setMobileRunning(false);
          clearMovementInput();
          onStart();
          requestAnimationFrame(() => viewport.current?.focus({ preventScroll: true }));
        }
      }}
      onKeyUp={(event) => {
        const key = event.key.toLowerCase();
        keys.current.delete(key);
        if (key === 'e' || key === 'enter') interactionHeld.current = false;
      }}
    >
      <div ref={host} className={css.canvas} />
      <button
        type="button"
        className={css.recenter}
        aria-label="Recentralizar câmera atrás do Viajante"
        title="Recentralizar câmera"
        onClick={() => {
          cameraControl.current?.recenter();
          viewport.current?.focus({ preventScroll: true });
        }}
      >Centralizar câmera</button>
      <span className={css.cameraHint} aria-hidden="true">Arraste o cenário para olhar ao redor</span>
      <header className={css.title} data-playing={playing}>
        <small>Gênesis 1:3–5 · Representação artística</small>
        <h2>Dia 1 — Luz e trevas</h2>
      </header>
      <span id="creation-3d-controls" hidden>Use WASD, setas ou os controles de toque. Shift ou o botão RUN acelera. Pressione E ao alcançar o marco.</span>
      {playing ? (
        <div className={css.caption}>
          <small>Gênesis 1:3–5</small>
          <p aria-live="polite">{captions[caption]}</p>
          <button type="button" onClick={completeObservation}>Voltar à exploração</button>
        </div>
      ) : (
        <>
          <p className={css.hint} role="status" aria-live="polite" aria-atomic="true">
            {completed ? 'Luz e trevas separadas. Responda ao desafio.' :
              near ? 'Marco da luz ao alcance · E para observar · Shift corre.' : 'Encontre o Marco da luz · Shift corre.'}
          </p>
          <div className={css.pad} role="group" aria-label="Controles de movimento">
            {directions.map(({ key, symbol, label }) => (
              <button
                type="button" key={key} aria-label={label}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  touches.current.set(event.pointerId, key);
                }}
                onLostPointerCapture={(event) => touches.current.delete(event.pointerId)}
                onPointerUp={(event) => touches.current.delete(event.pointerId)}
                onPointerCancel={(event) => touches.current.delete(event.pointerId)}
              >{symbol}</button>
            ))}
            <button
              type="button"
              className={css.run}
              aria-label={mobileRunning ? 'Desativar corrida' : 'Ativar corrida'}
              aria-pressed={mobileRunning}
              onClick={() => setMobileRunning((running) => !running)}
            >{mobileRunning ? 'ON' : 'RUN'}</button>
          </div>
          {near && !completed && <button className={css.interact} onClick={() => {
            setMobileRunning(false);
            clearMovementInput();
            onStart();
            requestAnimationFrame(() => viewport.current?.focus({ preventScroll: true }));
          }}>Observar o marco · E</button>}
        </>
      )}
    </div>
  );
}
