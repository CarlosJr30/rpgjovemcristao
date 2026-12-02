'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import { OfficialTravelerPortrait } from '../journey/components/official-traveler-portrait';
import {
  type TravelerFace,
  type TravelerHair,
} from '../journey/data/traveler-visuals';
import { RequireTraveler } from '../journey/components/shell';
import type { Traveler } from '../journey/domain/traveler';
import { WORLDS, storyRoute, worldRoute, type World } from './catalog';
import {
  nextStory,
  progressFor,
  storyStatus,
  worldSummary,
  type StoryProgress,
} from './progression';
import { useStoryProgress } from './use-story-progress';
import {
  getOnlineSyncStatus,
  subscribeOnlineSync,
} from '../../lib/supabase/online-sync';
import css from './journey-map.module.css';

type NodeState =
  'available' | 'in-progress' | 'completed' | 'locked' | 'preparing';
type NodeLayout = { x: number; y: number; mobileX: number; mobileY: number };

export const STATUS_LABELS = {
  completed: 'Concluído',
  available: 'Disponível',
  locked: 'Bloqueado',
};

// Positions follow the approved clean scenic compositions; identity and ordering
// remain sourced from WORLDS rather than the numbered art boards.
const WORLD_NODE_LAYOUT: Record<string, NodeLayout> = {
  origins: { x: 14, y: 32, mobileX: 26, mobileY: 24 },
  patriarchs: { x: 34, y: 38, mobileX: 71, mobileY: 35 },
  liberation: { x: 54, y: 31, mobileX: 26, mobileY: 43 },
  'promised-land': { x: 74, y: 36, mobileX: 71, mobileY: 51 },
  kings: { x: 88, y: 47, mobileX: 26, mobileY: 60 },
  return: { x: 67, y: 54, mobileX: 71, mobileY: 67 },
  jesus: { x: 47, y: 53, mobileX: 26, mobileY: 77 },
  church: { x: 28, y: 63, mobileX: 71, mobileY: 79 },
  'new-creation': { x: 40, y: 77, mobileX: 53, mobileY: 91 },
};

const NODE_LABELS: Record<NodeState, string> = {
  available: 'Disponível',
  'in-progress': 'Em andamento',
  completed: 'Concluído',
  locked: 'Bloqueado',
  preparing: 'Em preparação',
};

const WORLD_REGION_ART: Record<string, string> = {
  patriarchs: '/assets/journey/rpg2-009/worlds/patriarchs-region.png',
  return: '/assets/journey/rpg2-009/worlds/return-region.png',
  'new-creation': '/assets/journey/rpg2-009/worlds/new-creation-region.png',
};

function stateForWorld(
  world: World,
  travelerId: string,
  records: readonly StoryProgress[],
): NodeState {
  if (world.stories.length === 0) return 'preparing';
  const summary = worldSummary(world, travelerId, records);
  if (summary.status === 'completed') return 'completed';
  if (summary.status === 'locked') return 'locked';
  const hasProgress = world.stories.some((story) => {
    const record = progressFor(story.id, travelerId, records);
    return Boolean(
      record &&
      (record.completed_steps.length > 0 ||
        record.video_completed ||
        record.reward_receipt),
    );
  });
  return hasProgress ? 'in-progress' : 'available';
}

function stateDescription(state: NodeState, world: World): string {
  return state === 'preparing'
    ? 'Bloqueado · conteúdo em preparação'
    : NODE_LABELS[state] +
        (world.stories.length ? '' : ' · conteúdo em preparação');
}

function routePath(mobile = false) {
  const points = WORLDS.map((world) => {
    const layout = WORLD_NODE_LAYOUT[world.id];
    return mobile
      ? { x: layout.mobileX * 5.62, y: layout.mobileY * 10 }
      : { x: layout.x * 10, y: layout.y * 5.62 };
  });
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    const previous = points[index - 1];
    const midpoint = (previous.x + point.x) / 2;
    return `${path} C ${midpoint} ${previous.y}, ${midpoint} ${point.y}, ${point.x} ${point.y}`;
  }, '');
}

function WorldPin({
  world,
  travelerId,
  records,
  selected,
  onSelect,
}: {
  world: World;
  travelerId: string;
  records: readonly StoryProgress[];
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const state = stateForWorld(world, travelerId, records);
  const layout = WORLD_NODE_LAYOUT[world.id];
  const vars = {
    '--node-x': `${layout.x}%`,
    '--node-y': `${layout.y}%`,
    '--node-mobile-x': `${layout.mobileX}%`,
    '--node-mobile-y': `${layout.mobileY}%`,
  } as CSSProperties;
  return (
    <li className={css.node} key={world.id} style={vars}>
      <button
        className={css.nodeButton}
        type="button"
        data-state={state}
        data-selected={selected}
        aria-pressed={selected}
        aria-label={`Selecionar ${world.title}: ${stateDescription(state, world)}`}
        aria-controls="selected-world"
        onClick={() => onSelect(world.id)}
      >
        <span className={css.pinImage} data-state={state} aria-hidden="true">
          <Image
            src="/assets/journey/rpg2-009/pin.png"
            alt=""
            width={347}
            height={449}
            sizes="32px"
          />
          {state === 'locked' || state === 'preparing' ? (
            <Image
              className={css.lockImage}
              src="/assets/journey/rpg2-009/lock-silver.png"
              alt=""
              width={224}
              height={266}
              sizes="18px"
            />
          ) : (
            <span className={css.stateMark}>
              {state === 'completed'
                ? '✓'
                : state === 'in-progress'
                  ? '◒'
                  : '•'}
            </span>
          )}
        </span>
        <span className={css.nodeCopy}>
          <span className={css.nodeTitle}>{world.title}</span>
          <span className={css.nodeState}>
            {stateDescription(state, world)}
          </span>
        </span>
      </button>
    </li>
  );
}

export function WorldMapView({
  travelerId,
  traveler,
  records,
  loading = false,
  error = '',
}: {
  travelerId: string;
  traveler?: Traveler;
  records: readonly StoryProgress[];
  loading?: boolean;
  error?: string;
}) {
  const [selectedId, setSelectedId] = useState(WORLDS[0].id);
  const onlineSync = useSyncExternalStore(
    subscribeOnlineSync,
    getOnlineSyncStatus,
    getOnlineSyncStatus,
  );
  const selectedWorld =
    WORLDS.find((world) => world.id === selectedId) ?? WORLDS[0];
  const selectedState = stateForWorld(selectedWorld, travelerId, records);
  const summary = worldSummary(selectedWorld, travelerId, records);
  const next = nextStory(travelerId, records);
  const canResumeSelected =
    selectedWorld.stories.length > 0 &&
    next?.worldId === selectedWorld.id &&
    storyStatus(next, travelerId, records) === 'available';
  const portraitVariant = (
    value: number | undefined,
  ): TravelerFace & TravelerHair => (value === 2 || value === 3 ? value : 1);

  return (
    <main className={css.page} aria-labelledby="world-map-title">
      <div className={css.sceneLayout}>
        <div
          className={css.mapStage}
          role="group"
          aria-label="Mapa interativo com nove mundos bíblicos"
        >
          <div
            className={css.scenery}
            role="img"
            aria-label="Paisagem ilustrada da Jornada Bíblica"
          />
          <header className={css.pageHeader}>
            <h1 id="world-map-title" className={css.visuallyHidden}>
              Mapa da Jornada Bíblica
            </h1>
            <Image
              className={css.titleBanner}
              src="/assets/journey/rpg2-009/title.png"
              alt=""
              width={1000}
              height={300}
              priority
            />
            <Link
              className={css.campLink}
              href="/journey"
              aria-label="Voltar ao Acampamento Principal"
            >
              ← Acampamento
            </Link>
          </header>
          {loading && (
            <p role="status" className={css.notice}>
              Consultando seu progresso oficial…
            </p>
          )}
          {error && (
            <p role="alert" className={css.notice}>
              {error} O progresso não está confirmado.
            </p>
          )}
          <svg
            className={`${css.route} ${css.desktopRoute}`}
            viewBox="0 0 1000 562"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path className={css.routeOutline} d={routePath()} />
            <path className={css.routeLine} d={routePath()} />
          </svg>
          <svg
            className={`${css.route} ${css.mobileRoute}`}
            viewBox="0 0 562 1000"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path className={css.routeOutline} d={routePath(true)} />
            <path className={css.routeLine} d={routePath(true)} />
          </svg>

          {traveler && (
            <figure className={css.traveler}>
              <OfficialTravelerPortrait
                identity={
                  traveler.avatar.gender === 'female' ? 'female' : 'male'
                }
                face={portraitVariant(traveler.avatar.face)}
                hair={portraitVariant(traveler.avatar.hair)}
                customization
                className={css.travelerAvatar}
                sizes="(max-width: 700px) 28vw, 21vw"
                alt={`${traveler.name}, viajante`}
              />
            </figure>
          )}

          <ol className={css.nodes} aria-label="Selecione um mundo">
            {WORLDS.map((world) => (
              <WorldPin
                key={world.id}
                world={world}
                travelerId={travelerId}
                records={records}
                selected={selectedWorld.id === world.id}
                onSelect={setSelectedId}
              />
            ))}
          </ol>
        </div>
        <section
          id="selected-world"
          className={css.worldPanel}
          data-state={selectedState}
          aria-live="polite"
          aria-labelledby="selected-world-title"
        >
          <div className={css.panelCopy}>
            <p className={css.eyebrow}>
              Mundo {selectedWorld.order.toString().padStart(2, '0')} ·{' '}
              {NODE_LABELS[selectedState]}
            </p>
            <h2 id="selected-world-title">{selectedWorld.title}</h2>
            <p>{selectedWorld.description}</p>
            {selectedWorld.stories.length > 0 && !loading && !error ? (
              <div className={css.progressText}>
                História principal: {summary.completed} de{' '}
                {selectedWorld.stories.length} histórias concluídas.
                <progress
                  aria-label="Histórias concluídas"
                  value={summary.completed}
                  max={selectedWorld.stories.length}
                />
              </div>
            ) : selectedWorld.stories.length > 0 ? (
              <p className={css.progressText}>
                Histórico não confirmado no momento.
              </p>
            ) : (
              <p className={css.progressText}>
                Conteúdo e atividades deste mundo em preparação.
              </p>
            )}
            <p className={css.optionalText}>
              Desafios opcionais ainda não estão cadastrados para este mundo.
            </p>
          </div>
          {WORLD_REGION_ART[selectedWorld.id] && (
            <Image
              className={css.regionDetail}
              src={WORLD_REGION_ART[selectedWorld.id]}
              alt=""
              width={1448}
              height={1086}
              sizes="(max-width: 700px) 26vw, 12vw"
            />
          )}
          <div className={css.panelActions}>
            {canResumeSelected && !loading && !error && next ? (
              <Link className={css.primaryAction} href={storyRoute(next.id)}>
                <span className={css.actionLabel}>
                  {progressFor(next.id, travelerId, records)?.completed_steps
                    .length
                    ? 'Retomar história principal'
                    : 'Começar história principal'}
                </span>
              </Link>
            ) : (
              <Link
                className={css.primaryAction}
                href={worldRoute(selectedWorld.id)}
                prefetch={false}
              >
                <span className={css.actionLabel}>
                  {selectedWorld.stories.length
                    ? 'Consultar histórias'
                    : 'Ver preparação'}
                </span>
              </Link>
            )}
          </div>
        </section>
      </div>
      {onlineSync.message && (
        <p className={css.onlineNotice} role="status">
          {onlineSync.message}
        </p>
      )}
      <p className={css.economyNotice} role="note">
        Economia em transição: recompensas da Jornada e compras de equipamentos
        estão pausadas nesta versão. Trocas de equipamento exigem confirmação do
        servidor. Progresso local não concede XP, moedas ou baús online. Arena e
        Torre consultam somente o servidor; saldos antigos aguardam
        reconciliação.
      </p>
      <p className={css.mapNote}>
        O mapa mostra o catálogo oficial. Progresso e conclusão dependem dos
        registros confirmados do Viajante.
      </p>
    </main>
  );
}

function TravelerMap({ traveler }: { traveler: Traveler }) {
  const progress = useStoryProgress(traveler.id);
  return (
    <WorldMapView travelerId={traveler.id} traveler={traveler} {...progress} />
  );
}

export function StoryMapScreen() {
  return (
    <RequireTraveler>
      {(traveler) => <TravelerMap key={traveler.id} traveler={traveler} />}
    </RequireTraveler>
  );
}
