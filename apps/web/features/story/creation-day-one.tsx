'use client';

import { type Ref, useCallback, useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import * as T from 'three';
import type { Appearance, AvatarConfig } from '../journey/domain/traveler';
import { CreationAvatarMotion } from './creation-avatar-motion';
import { CreationCamera } from './creation-camera';
import { CreationCinematics, type CinematicResult, type CinematicSequence, type CinematicState } from './creation-cinematics';
import { createDayOneOpeningGate, createDayOnePresentation, DAY_ONE_CINEMATIC, DAY_ONE_OPENING } from './creation-day-one-cinematic';
import { buildDayOneWorld, LIGHT_MARKER_Z } from './creation-day-one-world';
import { CreationMovementController, moveCreationTraveler } from './creation-movement';
import css from './creation-day-one.module.css';

const directions = [
  { key: 'arrowup', symbol: '↑', label: 'Avançar' },
  { key: 'arrowleft', symbol: '←', label: 'Mover à esquerda' },
  { key: 'arrowdown', symbol: '↓', label: 'Recuar' },
  { key: 'arrowright', symbol: '→', label: 'Mover à direita' },
] as const;
const movement = new Set(['w', 'a', 's', 'd', ...directions.map(({ key }) => key)]);
export default function CreationDayOne({
  appearance, identity, completed, cinematicRef, onObserveMarker, onObservationEnd, onUnavailable,
}: {
  appearance: Appearance;
  identity?: AvatarConfig;
  completed: boolean;
  cinematicRef?: Ref<() => boolean>;
  onObserveMarker: () => void;
  onObservationEnd: (result: CinematicResult) => void;
  onUnavailable: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const keys = useRef(new Set<string>());
  const touches = useRef(new Map<number, string>());
  const interactionHeld = useRef(false);
  const cameraControl = useRef<CreationCamera | null>(null);
  const [cinematic] = useState(() => new CreationCinematics());
  const [tryOpening] = useState(createDayOneOpeningGate);
  const { narration } = cinematic;
  const startPresentation = useRef<((voice: boolean, volume: number) => boolean) | null>(null);
  const [mobileRunning, setMobileRunning] = useState(false);
  const [narrationEnabled, setNarrationEnabled] = useState(false);
  const [narrationVolume, setNarrationVolume] = useState(0.8);
  const [captionsVisible, setCaptionsVisible] = useState(true);
  const [audioSettingsOpen, setAudioSettingsOpen] = useState(false);
  const [cinematicState, setCinematicState] = useState<CinematicState>('exploring');
  const [activeSequence, setActiveSequence] = useState<CinematicSequence>();
  const [near, setNear] = useState(false);
  const [caption, setCaption] = useState(0);
  const clearMovementInput = useCallback(() => {
    keys.current.clear();
    touches.current.clear();
  }, []);
  const clearInput = useCallback(() => {
    clearMovementInput();
    interactionHeld.current = false;
    setMobileRunning(false);
  }, [clearMovementInput]);
  const beginObservation = () => {
    if (completed || !startPresentation.current?.(narrationEnabled, narrationVolume)) return false;
    viewport.current?.focus({ preventScroll: true });
    return true;
  };
  useImperativeHandle(cinematicRef, () => beginObservation);
  const finish = useEffectEvent((result: CinematicResult, sequence: CinematicSequence) => {
    setCinematicState('exploring');
    setActiveSequence(undefined);
    if (sequence.completesObservation) {
      onObservationEnd(result);
    }
    // Keep focus in Objectives or the Diary if the player moved there during playback.
    if (document.activeElement === document.body || viewport.current?.contains(document.activeElement)) {
      viewport.current?.focus({ preventScroll: true });
    }
  });
  const observe = useEffectEvent(onObserveMarker);
  const unavailable = useEffectEvent(onUnavailable);
  const phase = useEffectEvent(() => ({ completed, mobileRunning }));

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
    let world: ReturnType<typeof buildDayOneWorld>;
    try {
      world = buildDayOneWorld(appearance, identity, compact);
    } catch {
      renderer.dispose();
      renderer.forceContextLoss();
      unavailable();
      return;
    }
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
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let time = 0;
    let last = 0;
    let close: boolean | undefined;
    let lastCaption = 0;
    let lastState: CinematicState | undefined;
    let failed = false;
    let lightRevealed = false;
    let pendingResult: { result: CinematicResult; sequence: CinematicSequence } | undefined;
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
      syncVisibility();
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
    const abandonRenderer = () => {
      if (failed) return;
      failed = true;
      renderer.setAnimationLoop(null);
      startPresentation.current = null;
      pendingResult = undefined;
      cinematic.cancel(false);
      clearInput();
      endCameraDrag();
      unavailable();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      abandonRenderer();
    };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.userSelect = 'none';
    const endCameraDrag = (event?: PointerEvent) => {
      if (event && dragPointer !== event.pointerId) return;
      if (dragPointer !== null && renderer.domElement.hasPointerCapture(dragPointer))
        renderer.domElement.releasePointerCapture(dragPointer);
      dragPointer = null;
      viewport.current?.removeAttribute('data-orbiting');
    };
    const beginCameraDrag = (event: PointerEvent) => {
      if (cinematic.active || event.target !== renderer.domElement || event.button !== 0) return;
      const bounds = renderer.domElement.getBoundingClientRect();
      if (event.pointerType === 'touch' && event.clientX < bounds.left + bounds.width * 0.48) return;
      dragPointer = event.pointerId;
      previousPointerX = event.clientX;
      previousPointerY = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
      viewport.current?.setAttribute('data-orbiting', 'true');
      event.preventDefault();
    };
    const moveCameraDrag = (event: PointerEvent) => {
      if (cinematic.active || dragPointer !== event.pointerId) return;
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
    window.addEventListener('blur', clearInput);
    function syncVisibility() {
      if (!visible || document.hidden) {
        cinematic.setSuspended(true);
        last = 0;
        clearInput();
        endCameraDrag();
      }
    }
    document.addEventListener('visibilitychange', syncVisibility);
    fitViewport();
    function startSequence(sequence: CinematicSequence, voice: boolean, volume: number) {
      if (failed || pendingResult || cinematic.active || !visible || document.hidden) return false;
      const presentation = createDayOnePresentation(world, thirdPersonCamera, avatarMotion, reduced.matches, sequence);
      endCameraDrag();
      clearMovementInput();
      const started = cinematic.start(sequence, {
        ...presentation,
        end(result) {
          if (sequence.completesObservation) lightRevealed = result === 'finished';
          lastLight = -1;
          clearInput();
          pendingResult = { result, sequence };
        },
      }, sequence.completesObservation === true && voice, volume);
      if (started) {
        setMobileRunning(false);
        setActiveSequence(sequence);
        setCinematicState(cinematic.state);
        setCaption(0);
      }
      return started;
    }
    const startOpening = () => startSequence(DAY_ONE_OPENING, false, 0);
    startPresentation.current = (voice, volume) => {
      if (container.dataset.ready !== 'true') return false;
      return startSequence(DAY_ONE_CINEMATIC, voice, volume);
    };
    function drawFrame(now: number) {
      if (!visible || document.hidden) {
        last = 0;
        return;
      }
      // Resume after all document visibility listeners, including the global audio manager.
      cinematic.setSuspended(false);
      const frame = last === 0 ? 16 : now - last;
      const elapsedDelta = last === 0 ? 0 : frame / 1000;
      const dt = Math.min(elapsedDelta, 0.05);
      last = now;
      const { completed, mobileRunning } = phase();
      const presenting = cinematic.active;
      // A slow GPU can limit movement steps, but it must not stretch the presentation.
      cinematic.tick(elapsedDelta, dt);
      if (lastState !== cinematic.state) {
        lastState = cinematic.state;
        setCinematicState(lastState);
      }
      const nextCaption = cinematic.captionIndex;
      if (nextCaption !== lastCaption) {
        lastCaption = nextCaption;
        setCaption(nextCaption);
      }
      const paused = cinematic.state === 'paused';
      if (!paused) time += dt;
      if (frame < 250) {
        frameTime += (frame - frameTime) * 0.05;
        slowTime = frameTime > 27 ? slowTime + dt : 0;
        if (slowTime > 2.1 && quality > 0.76) {
          quality = Math.max(0.76, quality - 0.12);
          slowTime = 0;
          fitViewport();
        }
      }
      const actor = world.avatar.position;
      const lit = Number(completed || lightRevealed);
      if (!presenting && lit !== lastLight) {
        world.illuminate(lit);
        lastLight = lit;
      }
      world.updateAtmosphere(reduced.matches ? 0 : time);
      const held = [...touches.current.values()];
      const down = (key: string) => keys.current.has(key) || held.includes(key);
      const dx = Number(down('d') || down('arrowright')) - Number(down('a') || down('arrowleft'));
      const dz = Number(down('s') || down('arrowdown')) - Number(down('w') || down('arrowup'));
      const sprinting = (down('shift') || mobileRunning) && (dx !== 0 || dz !== 0) && !presenting;
      const movementState = movementControl.update(
        dx,
        dz,
        down('shift') || mobileRunning,
        presenting,
        true,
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
          sprinting ? movementState.speedMultiplier : 1,
        );
        actor.set(next.x, 0, next.z);
        const facing = Math.atan2(-dx, -dz);
        const angle = facing - world.avatar.rotation.y;
        world.avatar.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 8));
      }
      if (!presenting) avatarMotion.update(mode, dt, reduced.matches);
      world.crystal.position.y = 1.28 + (reduced.matches ? 0 : Math.sin(time * 2.4) * 0.18);
      if (!reduced.matches) world.crystal.rotation.y = time * 0.72;
      const isNear = Math.hypot(actor.x, actor.z - LIGHT_MARKER_Z) < 2.6;
      if (isNear !== close) {
        close = isNear;
        setNear(close);
        if (close) observe();
      }
      if (!presenting) thirdPersonCamera.follow(actor, dt);
      renderer.render(world.scene, camera);
      if (failed) return;
      if (pendingResult) {
        const { result, sequence } = pendingResult;
        pendingResult = undefined;
        finish(result, sequence);
      }
      if (!container.dataset.ready) container.dataset.ready = 'true';
      tryOpening(!completed && !cinematic.active, startOpening);
    }
    renderer.setAnimationLoop((now) => {
      try {
        drawFrame(now);
      } catch {
        abandonRenderer();
      }
    });
    viewport.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('blur', clearInput);
      window.removeEventListener('blur', clearCameraDrag);
      document.removeEventListener('visibilitychange', syncVisibility);
      resize.disconnect();
      renderer.setAnimationLoop(null);
      startPresentation.current = null;
      cinematic.cancel(false);
      clearInput();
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
  }, [appearance, identity, clearInput, clearMovementInput, cinematic, tryOpening]);

  const presenting = cinematicState !== 'exploring';
  const opening = activeSequence === DAY_ONE_OPENING;
  return (
    <div
      className={css.scene}
      ref={viewport}
      tabIndex={0}
      role="group"
      aria-label="Exploração 3D do Dia 1"
      aria-describedby="creation-3d-controls"
      data-presenting={presenting}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) clearInput(); }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && cinematic.active) {
          event.preventDefault();
          event.stopPropagation();
          cinematic.cancel();
          setCinematicState(cinematic.state);
          return;
        }
        if (event.target !== event.currentTarget &&
          (event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable="true"]')) return;
        const key = event.key.toLowerCase();
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (cinematic.active) {
          if (movement.has(key) || ['shift', 'e', 'enter'].includes(key)) event.preventDefault();
          return;
        }
        if (key === 'shift') {
          event.preventDefault();
          keys.current.add(key);
        } else if (movement.has(key)) {
          event.preventDefault();
          keys.current.add(key);
        } else if (event.target === event.currentTarget && !event.repeat && near &&
          !completed && !interactionHeld.current && (key === 'e' || key === 'enter')) {
          event.preventDefault();
          interactionHeld.current = true;
          beginObservation();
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
        hidden={presenting}
        onClick={() => {
          if (!cinematic.active) cameraControl.current?.recenter();
          viewport.current?.focus({ preventScroll: true });
        }}
      >Centralizar câmera</button>
      <span className={css.cameraHint} hidden={presenting} aria-hidden="true">Arraste o cenário para olhar ao redor</span>
      <button
        type="button"
        className={css.audioTrigger}
        aria-controls="creation-audio-settings"
        aria-expanded={audioSettingsOpen}
        onClick={() => setAudioSettingsOpen((open) => !open)}
      >Áudio</button>
      {audioSettingsOpen && (
        <section id="creation-audio-settings" className={css.audioSettings} aria-label="Áudio e legendas">
          <label>
            <input
              type="checkbox"
              checked={narrationEnabled}
              disabled={!DAY_ONE_CINEMATIC.audio}
              onChange={(event) => {
                setNarrationEnabled(event.currentTarget.checked);
                narration.setEnabled(event.currentTarget.checked);
              }}
            />
            Ativar narração
          </label>
          <p role="status">
            {DAY_ONE_CINEMATIC.audio
              ? 'A narração usa a faixa aprovada desta sequência.'
              : 'A narração em português do Brasil aguarda uma gravação aprovada. As legendas continuam disponíveis.'}
          </p>
          <label className={css.volumeControl}>
            Volume da narração
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={narrationVolume}
              disabled={!DAY_ONE_CINEMATIC.audio}
              onChange={(event) => {
                const value = Number(event.currentTarget.value);
                setNarrationVolume(value);
                narration.setVolume(value);
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={captionsVisible}
              onChange={(event) => setCaptionsVisible(event.currentTarget.checked)}
            />
            Mostrar legendas
          </label>
        </section>
      )}
      <header className={css.title} data-playing={presenting && !opening}>
        <small>Gênesis 1:3–5 · Representação artística</small>
        <h2>Dia 1 — Luz e trevas</h2>
      </header>
      <span id="creation-3d-controls" hidden>Use WASD, setas ou os controles de toque. Mantenha Shift pressionado enquanto se move para correr; no celular, o botão RUN alterna a corrida. Arraste o mouse para olhar ao redor. Pressione E ao alcançar o marco.</span>
      {presenting ? (
        <div className={css.cinematicFooter}>
          {captionsVisible && cinematicState !== 'restoring' && (
            <div className={css.caption}>
              <small>Gênesis 1:3–5</small>
              <p aria-live="polite">{(activeSequence ?? DAY_ONE_CINEMATIC).captions[caption]?.text ?? ''}</p>
            </div>
          )}
          {cinematicState === 'restoring' && !opening ? (
            <p className={css.captionActions} role="status">Voltando à exploração…</p>
          ) : (
            <div className={css.captionActions} role="group" aria-label="Controles da apresentação">
              {!opening && <button type="button" onClick={() => {
                cinematic.setPaused(cinematic.state !== 'paused');
                setCinematicState(cinematic.state);
              }}>{cinematicState === 'paused' ? 'Retomar apresentação' : 'Pausar apresentação'}</button>}
              {!opening && <button type="button" onClick={() => {
                if (!cinematic.repeat()) return;
                setCinematicState(cinematic.state);
                setCaption(0);
              }}>Repetir trecho</button>}
              <button type="button" onClick={() => {
                cinematic.skip(opening);
                setCinematicState(cinematic.state);
                if (opening) viewport.current?.focus({ preventScroll: true });
              }}>{opening ? 'Pular abertura' : 'Pular apresentação'}</button>
            </div>
          )}
        </div>
      ) : (
        <>
          <p className={css.hint} role="status" aria-live="polite" aria-atomic="true">
            {completed ? 'Luz e trevas separadas. Marco da luz visitado.' :
              near ? 'Marco da luz ao alcance · E para observar · Shift corre.' : 'Encontre o Marco da luz · Shift corre.'}
          </p>
          <div className={css.pad} role="group" aria-label="Controles de movimento">
            {directions.map(({ key, symbol, label }) => (
              <button
                type="button" key={key} aria-label={label}
                onPointerDown={(event) => {
                  if (cinematic.active) return;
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
          {near && !completed && <button className={css.interact} onClick={beginObservation}>Observar o marco · E</button>}
        </>
      )}
    </div>
  );
}
