'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import * as T from 'three';
import type { Appearance, AvatarConfig } from '../journey/domain/traveler';
import type { CreationMarker } from './creation-days';
import { CREATION_DAY_SCENES, buildCreationDaysWorld, walkCreationWorld } from './creation-days-world';
import { CreationCamera } from './creation-camera';
import { CreationMovementController } from './creation-movement';
import css from './creation-days-3d.module.css';

const beats: Record<number, readonly [string, string, string]> = {
  2: ['As águas ocupam a cena.', 'Uma expansão se estabelece entre as águas.', 'O relato chama essa expansão de céu.'],
  3: ['As águas se reúnem.', 'A porção seca aparece.', 'A terra faz brotar vegetação, conforme o relato.'],
  4: ['Os luminares aparecem no céu.', 'O maior luminar marca o dia; o menor, a noite.', 'Eles marcam tempos determinados, dias e anos; as estrelas também aparecem no relato.'],
  5: ['As águas ganham vida.', 'Criaturas marinhas atravessam os mares.', 'Aves cruzam a expansão dos céus.'],
  6: ['Animais terrestres povoam a paisagem.', 'O relato apresenta homem e mulher.', 'A humanidade é descrita como criada à imagem de Deus.'],
  7: ['A obra da Criação está completa.', 'O sétimo dia é separado no relato.', 'A cena se aquieta para marcar o descanso.'],
};
const creationReview = [
  { title: 'Luz', symbol: '◉' },
  { title: 'Firmamento', symbol: '≋' },
  { title: 'Terra e vegetação', symbol: '♧' },
  { title: 'Luminares', symbol: '☼' },
  { title: 'Peixes e aves', symbol: '≈' },
  { title: 'Animais e humanidade', symbol: '◇' },
] as const;

const directions = [
  { key: 'arrowup', symbol: '↑', label: 'Avançar' },
  { key: 'arrowleft', symbol: '←', label: 'Mover à esquerda' },
  { key: 'arrowdown', symbol: '↓', label: 'Recuar' },
  { key: 'arrowright', symbol: '→', label: 'Mover à direita' },
] as const;
const movement = new Set(['w', 'a', 's', 'd', 'shift', ...directions.map(({ key }) => key)]);

export default function CreationDays3D({
  dayNumber, title, reference, markers, appearance, identity, completedMarkers,
  observedMarkerIds, requestedMarker, onObserveMarker, onCompleteMarker, onUnavailable,
}: {
  dayNumber: 2 | 3 | 4 | 5 | 6 | 7;
  title: string;
  reference: string;
  markers: readonly CreationMarker[];
  appearance: Appearance;
  identity?: AvatarConfig;
  completedMarkers: readonly string[];
  observedMarkerIds: readonly string[];
  requestedMarker?: { id: string; nonce: number };
  onObserveMarker: (id: string) => void;
  onCompleteMarker: (id: string) => void;
  onUnavailable: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const stopCameraOrbit = useRef<() => void>(() => {});
  const keys = useRef(new Set<string>());
  const touches = useRef(new Map<number, string>());
  const cinematic = useRef<{ id: string; started: number } | null>(null);
  const completedIds = useRef(new Set<string>());
  const complete = useEffectEvent(onCompleteMarker);
  const observe = useEffectEvent(onObserveMarker);
  const unavailable = useEffectEvent(onUnavailable);
  const [nearMarker, setNearMarker] = useState<string>();
  const [activeMarker, setActiveMarker] = useState<string>();
  const [caption, setCaption] = useState(0);
  const [retrospectiveStep, setRetrospectiveStep] = useState(0);
  const clearInput = () => { keys.current.clear(); touches.current.clear(); };
  const restoreExplorationFocus = () => {
    if (document.activeElement === document.body || viewport.current?.contains(document.activeElement)) {
      viewport.current?.focus({ preventScroll: true });
    }
  };

  const beginCinematic = useCallback((markerId: string) => {
    if (completedMarkers.includes(markerId) || cinematic.current) return;
    stopCameraOrbit.current();
    cinematic.current = { id: markerId, started: performance.now() };
    setCaption(0);
    setRetrospectiveStep(0);
    setActiveMarker(markerId);
  }, [completedMarkers]);

  useEffect(() => {
    completedIds.current = new Set(completedMarkers);
  }, [completedMarkers]);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const compact = window.matchMedia('(pointer: coarse), (max-width: 640px)').matches;
    let renderer: T.WebGLRenderer;
    try { renderer = new T.WebGLRenderer({ antialias: !compact, powerPreference: 'default' }); }
    catch { unavailable(); return; }
    renderer.shadowMap.enabled = !compact;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.append(renderer.domElement);
    const world = buildCreationDaysWorld(dayNumber, markers, appearance, identity, compact);
    const camera = new T.PerspectiveCamera(47, 1, 0.1, 140);
    camera.position.set(0.4, 3.05, world.avatar.position.z + (compact ? 5.8 : 5.3));
    const target = new T.Vector3(0, 1.2, world.avatar.position.z - 3.2);
    const thirdPersonCamera = new CreationCamera(camera, [], compact ? 5.8 : 5.3, target);
    const movementControl = new CreationMovementController();
    const desired = new T.Vector3();
    const look = new T.Vector3();
    const cinematicShot = new T.CubicBezierCurve3(
      new T.Vector3(0.1, 7.5, -5), new T.Vector3(-8, 10, -16),
      new T.Vector3(8, 8.5, -23), new T.Vector3(0, 6.2, -12),
    );
    let visible = false; let lastFrame = 0; let time = 0; let stride = 0; let walkBlend = 0; let runBlend = 0;
    let pixelScale = 1; let frameAverage = 16; let slowFor = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let priorNear = '';
    let dragPointer: number | null = null;
    let previousPointerX = 0;
    let previousPointerY = 0;
    const fit = () => {
      const { clientWidth: width, clientHeight: height } = container;
      visible = width > 0 && height > 0;
      if (!visible) { clearInput(); return; }
      camera.aspect = width / height;
      camera.fov = width < height ? 56 : 47;
      camera.updateProjectionMatrix();
      const pixelCap = compact ? 900_000 : 2_100_000;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.3 : 1.7, Math.sqrt(pixelCap / (width * height))) * pixelScale);
      renderer.setSize(width, height, false);
    };
    const resize = new ResizeObserver(fit);
    resize.observe(container);
    const lost = (event: Event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
      cinematic.current = null;
      clearInput();
      setActiveMarker(undefined);
      viewport.current?.focus({ preventScroll: true });
      unavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.userSelect = 'none';
    renderer.domElement.style.cursor = 'grab';
    const endCameraDrag = (event?: PointerEvent) => {
      if (event && dragPointer !== event.pointerId) return;
      const activePointer = dragPointer;
      dragPointer = null;
      viewport.current?.removeAttribute('data-orbiting');
      if (activePointer !== null && renderer.domElement.hasPointerCapture(activePointer)) {
        renderer.domElement.releasePointerCapture(activePointer);
      }
    };
    stopCameraOrbit.current = endCameraDrag;
    const beginCameraDrag = (event: PointerEvent) => {
      if (cinematic.current || event.target !== renderer.domElement || event.button !== 0) return;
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
      if (cinematic.current || dragPointer !== event.pointerId) return;
      thirdPersonCamera.orbit(event.clientX - previousPointerX, event.clientY - previousPointerY);
      previousPointerX = event.clientX;
      previousPointerY = event.clientY;
      event.preventDefault();
    };
    const clearCameraDrag = () => endCameraDrag();
    renderer.domElement.addEventListener('pointerdown', beginCameraDrag);
    renderer.domElement.addEventListener('pointermove', moveCameraDrag);
    renderer.domElement.addEventListener('pointerup', endCameraDrag);
    renderer.domElement.addEventListener('pointercancel', endCameraDrag);
    renderer.domElement.addEventListener('lostpointercapture', endCameraDrag);
    window.addEventListener('blur', clearInput);
    window.addEventListener('blur', clearCameraDrag);
    document.addEventListener('visibilitychange', clearInput);
    document.addEventListener('visibilitychange', clearCameraDrag);
    renderer.setAnimationLoop((now) => {
      if (!visible || document.hidden) { lastFrame = 0; return; }
      const frameDuration = lastFrame ? now - lastFrame : 16;
      const dt = lastFrame ? Math.min(frameDuration / 1000, 0.05) : 0;
      lastFrame = now; time += dt;
      if (frameDuration < 250 && pixelScale > 0.76) {
        frameAverage += (frameDuration - frameAverage) * .05;
        slowFor = frameAverage > 28 ? slowFor + dt : 0;
        if (slowFor > 2.1) {
          pixelScale = Math.max(.76, pixelScale - .12);
          slowFor = 0;
          fit();
        }
      }
      const held = [...touches.current.values()];
      const down = (key: string) => keys.current.has(key) || held.includes(key);
      const dx = Number(down('d') || down('arrowright')) - Number(down('a') || down('arrowleft'));
      const dz = Number(down('s') || down('arrowdown')) - Number(down('w') || down('arrowup'));
      const isCinematic = cinematic.current;
      const actor = world.avatar.position;
      const sprinting = down('shift') && (dx !== 0 || dz !== 0) && !isCinematic;
      const movementState = movementControl.update(
        dx,
        dz,
        sprinting,
        Boolean(isCinematic && dayNumber !== 7),
        !isCinematic || dayNumber === 7,
        dt,
      );
      const walking = movementState.mode === 'walk' || movementState.mode === 'run';
      runBlend = T.MathUtils.damp(runBlend, movementState.mode === 'run' ? 1 : 0, 8, dt);
      if (walking) {
        const next = walkCreationWorld(actor.x, actor.z, dx, dz, dt, sprinting ? movementState.speedMultiplier : 1);
        actor.set(next.x, 0, next.z);
        const facing = Math.atan2(-dx, -dz);
        const angle = facing - world.avatar.rotation.y;
        world.avatar.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 12));
      }
      walkBlend = T.MathUtils.damp(walkBlend, walking ? 1 : 0, 8, dt);
      stride += dt * (7 + walkBlend * 4 + runBlend * 3.2);
      world.legs.forEach((leg, index) => { leg.rotation.x = Math.sin(stride + index * Math.PI) * walkBlend * 0.5; world.arms[index]!.rotation.x = -Math.sin(stride + index * Math.PI) * walkBlend * 0.34; });
      world.torso.position.y = Math.abs(Math.sin(stride)) * walkBlend * 0.045 + Math.sin(time * 2.7) * (1 - walkBlend) * 0.016;
      world.torso.rotation.x = -runBlend * 0.07;
      world.cloak.rotation.x = 0.14 + walkBlend * (0.12 + Math.sin(stride) * 0.04) + runBlend * Math.sin(stride * 0.55) * 0.035;
      let closest = '';
      let closestDistance = 2.45;
      for (const marker of world.markerGroups) {
        const distance = Math.hypot(actor.x - marker.position.x, actor.z - marker.position.z);
        if (distance < closestDistance && !completedIds.current.has(marker.id)) { closest = marker.id; closestDistance = distance; }
      }
      if (closest !== priorNear) {
        priorNear = closest;
        setNearMarker(closest || undefined);
        if (closest) observe(closest);
      }
      const reducedMotionSequence = reducedMotion.matches && [2, 3, 4, 5, 6, 7].includes(dayNumber);
      const cinematicDuration = reducedMotionSequence ? 2400 : 7200;
      const elapsedCinematic = isCinematic ? now - isCinematic.started : 0;
      const cinematicProgress = isCinematic ? Math.min(1, elapsedCinematic / cinematicDuration) : 0;
      const reducedMotionBeat = Math.min(2, Math.floor(elapsedCinematic / (cinematicDuration / 3)));
      const visualProgress = !isCinematic
        ? 0
        : dayNumber === 2 && reducedMotion.matches
          ? 1
          : reducedMotionSequence
            ? reducedMotionBeat / 2
            : cinematicProgress;
      world.update(reducedMotion.matches ? 0 : time, visualProgress);
      desired.set(actor.x * 0.9 + 0.4, 3.05, actor.z + (compact ? 5.8 : 5.3));
      look.set(actor.x * 0.8, 1.2, actor.z - 3.2);
      if (isCinematic) {
        if (!reducedMotionSequence && dayNumber !== 7) {
          cinematicShot.getPoint(T.MathUtils.smoothstep(cinematicProgress, 0.04, 0.96), desired);
          look.set(0, 2.2, -13);
          if (dayNumber === 4) {
            const reveal = T.MathUtils.smoothstep(cinematicProgress, 0, .32);
            desired.z = T.MathUtils.lerp(desired.z, -5.4, reveal);
            look.set(0, T.MathUtils.lerp(2.2, 9.4, reveal), -28);
          } else if (dayNumber === 5) {
            look.set(4.4, 2.5, -24);
          }
        }
        const beat = reducedMotionBeat;
        setCaption((current) => current === beat ? current : beat);
        if (dayNumber === 7) {
          const recapBeat = reducedMotion.matches ? 5 : Math.min(5, Math.floor(elapsedCinematic / (cinematicDuration / 6)));
          setRetrospectiveStep((current) => current === recapBeat ? current : recapBeat);
        }
        if (elapsedCinematic >= cinematicDuration) {
          cinematic.current = null;
          clearInput();
          setActiveMarker(undefined);
          complete(isCinematic.id);
          if (document.activeElement === document.body || viewport.current?.contains(document.activeElement)) {
            viewport.current?.focus({ preventScroll: true });
          }
        }
      }
      if (isCinematic) {
        const followingAvatar = dayNumber === 7;
        target.lerp(look, 1 - Math.exp(-dt * (followingAvatar ? 6 : 2.1)));
        camera.position.lerp(desired, 1 - Math.exp(-dt * (followingAvatar ? 4.2 : 2.7)));
        camera.lookAt(target);
      } else {
        thirdPersonCamera.follow(actor, dt);
      }
      renderer.render(world.scene, camera);
      if (!container.dataset.ready) container.dataset.ready = 'true';
    });
    viewport.current?.focus({ preventScroll: true });
    return () => {
      clearInput();
      window.removeEventListener('blur', clearInput);
      window.removeEventListener('blur', clearCameraDrag);
      document.removeEventListener('visibilitychange', clearInput);
      document.removeEventListener('visibilitychange', clearCameraDrag);
      resize.disconnect(); renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      renderer.domElement.removeEventListener('pointerdown', beginCameraDrag);
      renderer.domElement.removeEventListener('pointermove', moveCameraDrag);
      renderer.domElement.removeEventListener('pointerup', endCameraDrag);
      renderer.domElement.removeEventListener('pointercancel', endCameraDrag);
      renderer.domElement.removeEventListener('lostpointercapture', endCameraDrag);
      endCameraDrag();
      stopCameraOrbit.current = () => {};
      world.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
      delete container.dataset.ready;
    };
  }, [dayNumber, markers, appearance, identity]);

  useEffect(() => {
    if (requestedMarker) beginCinematic(requestedMarker.id);
  }, [requestedMarker, beginCinematic]);

  const finishCinematic = () => {
    const current = cinematic.current;
    if (!current) return;
    cinematic.current = null;
    clearInput();
    setActiveMarker(undefined);
    onCompleteMarker(current.id);
    restoreExplorationFocus();
  };

  const cancelCinematic = () => {
    if (!cinematic.current) return;
    cinematic.current = null;
    clearInput();
    setActiveMarker(undefined);
    restoreExplorationFocus();
  };

  return (
    <div className={css.scene} ref={viewport} tabIndex={0} role="group" data-contemplating={Boolean(activeMarker && dayNumber === 7)}
      aria-label={`Exploração 3D do Dia ${dayNumber}`} aria-describedby={`creation-day-${dayNumber}-controls`}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) clearInput(); }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && cinematic.current) {
          event.preventDefault();
          event.stopPropagation();
          cancelCinematic();
          return;
        }
        if (event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea, [contenteditable="true"]')) return;
        const key = event.key.toLowerCase();
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (cinematic.current && dayNumber !== 7) {
          if (movement.has(key) || key === 'e' || key === 'enter') event.preventDefault();
          return;
        }
        if (movement.has(key)) { event.preventDefault(); keys.current.add(key); }
        else if ((key === 'e' || key === 'enter') && !event.repeat && nearMarker && !cinematic.current) { event.preventDefault(); beginCinematic(nearMarker); }
      }}
      onKeyUp={(event) => keys.current.delete(event.key.toLowerCase())}>
      <div ref={host} className={css.canvas} />
      <header className={css.title} data-playing={Boolean(activeMarker)}>
        <small>{CREATION_DAY_SCENES[dayNumber].source} · Representação artística</small>
        <h2>Dia {dayNumber} — {title}</h2>
      </header>
      <p className={css.hint} role="status" aria-live="polite" aria-atomic="true">
        {activeMarker ? 'Observe a sequência bíblica.' : nearMarker ? observedMarkerIds.includes(nearMarker)
          ? `Ponto de observação percebido nesta sessão: ${markers.find(({ id }) => id === nearMarker)?.label}. E — Interagir.`
          : `${markers.find(({ id }) => id === nearMarker)?.label} ao alcance · E — Interagir.` : `Explore e encontre ${markers.length > 1 ? 'os marcos' : 'o marco'} da cena.`}
      </p>
      <span id={`creation-day-${dayNumber}-controls`} hidden>Use WASD, as setas ou os controles de toque. Mantenha Shift pressionado enquanto se move para correr. Arraste o mouse para olhar ao redor. Pressione E ao alcançar um marco. Sequência baseada em {reference}; representação artística sem retratar Deus.</span>
      {activeMarker && (
        <div className={css.cinematic} data-contemplative={dayNumber === 7}>
          <small>{CREATION_DAY_SCENES[dayNumber].source}</small>
          <p aria-live="polite">{beats[dayNumber]![caption]}</p>
          {dayNumber === 7 && (
            <ol className={css.retrospective} aria-label="Retrospectiva visual dos seis dias anteriores">
              {creationReview.map(({ title: reviewTitle, symbol }, index) => (
                <li key={reviewTitle} data-recalled={index <= retrospectiveStep} data-active={index === retrospectiveStep} aria-current={index === retrospectiveStep ? 'step' : undefined}>
                  <span aria-hidden="true">{symbol}</span><small>Dia {index + 1} · {reviewTitle}</small>
                </li>
              ))}
            </ol>
          )}
          <div className={css.cinematicActions}>
            <button type="button" onClick={() => caption < 2 ? setCaption((value) => value + 1) : finishCinematic()}>
              {caption < 2 ? 'Continuar sequência' : 'Voltar à exploração'}
            </button>
            <button type="button" onClick={cancelCinematic}>Pular observação</button>
          </div>
        </div>
      )}
      {(!activeMarker || dayNumber === 7) && (
          <div className={css.pad} aria-label="Controles de movimento">
            {directions.map(({ key, symbol, label }) => <button type="button" key={key} aria-label={label}
              onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); touches.current.set(event.pointerId, key); }}
              onLostPointerCapture={(event) => touches.current.delete(event.pointerId)}
              onPointerUp={(event) => touches.current.delete(event.pointerId)}
              onPointerCancel={(event) => touches.current.delete(event.pointerId)}>{symbol}</button>)}
          </div>
      )}
      {!activeMarker && nearMarker && <button type="button" className={css.interact} onClick={() => beginCinematic(nearMarker)}>Observar marco · E</button>}
    </div>
  );
}
