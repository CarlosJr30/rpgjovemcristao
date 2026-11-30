'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type FormEvent,
} from 'react';
import type { ArchiveSnapshot } from '../../lib/supabase/online-sync';
import { getSupabaseBrowserClient } from '../../lib/supabase/client';
import {
  getCurrentOnlineUserId,
  getOnlineSessionRevision,
} from '../../lib/supabase/online-sync';
import {
  createCreationCheckpointRepository,
  CreationAttemptLimitReached,
  CreationCheckpointReadFailure,
  CreationCheckpointUnavailable,
  type CreationCheckpointSnapshot,
} from '../../lib/supabase/repositories/creation-checkpoint-repository';
import { creationManifestId } from './creation-manifest';
import {
  parseCreationManifestText,
  CREATION_CONTENT_V1,
  type CreationContentManifest,
} from './creation-days';
import { CREATION_DEMO_FEEDBACK } from './creation-demo-feedback';
import {
  recordCreationObservation,
  type CreationObservation,
} from './creation-observations';
import { creationQuizFromManifest } from './creation-quiz-content';
import {
  clearPendingQuiz,
  discardPendingQuizForOtherTraveler,
  invalidatePendingQuiz,
  preparePendingQuiz,
  readPendingQuiz,
} from './creation-pending-quiz';
import { ArchiveAccess } from '../release-ebd/archive';
import { AvatarRuntime } from '../journey/components/avatar-runtime';
import type { Point } from './creation-explorer-model';
import { movePoint, pointIsNear } from './creation-explorer-model';
import { creationPassageUrl } from './creation-days';
import { CreationHarmony } from './creation-harmony';
import { CreationFinale, CreationVideoStage } from './creation-finale';
import {
  CreationJourneySummary,
  CreationQuiz,
  type QuizAnswers,
} from './creation-quiz';
import { CreationDiaryChapter } from '../journey/components/creation-diary-chapter';
import book from '../journey/components/diary-experience.module.css';
import css from './creation-explorer.module.css';

const subscribeToBrowser = () => () => {};
type BrowserGraphics = 'pending' | 'available' | 'unavailable';
const browserGraphicsSnapshot = (): BrowserGraphics =>
  typeof WebGL2RenderingContext === 'undefined' ? 'unavailable' : 'available';
const serverWebGL2Snapshot = (): BrowserGraphics => 'pending';
const CreationDayOne = dynamic(() => import('./creation-day-one'), {
  ssr: false,
  loading: () => <p role="status">Carregando a exploração 3D…</p>,
});
const CreationDays3D = dynamic(() => import('./creation-days-3d'), {
  ssr: false,
  loading: () => <p role="status">Carregando o mundo 3D…</p>,
});
const DAY_ONE_STUDY = {
  question: 'Que expressão introduz a fala divina em Gênesis 1:3?',
  options: ['Disse Deus', 'Respondeu Moisés'],
  correctIndex: 0,
  explanation: 'O versículo começa introduzindo a fala de Deus.',
};
const START: Point = { x: 22, y: 52 };
const KEYS: Record<string, Point> = {
  w: { x: 0, y: -5 },
  arrowup: { x: 0, y: -5 },
  s: { x: 0, y: 5 },
  arrowdown: { x: 0, y: 5 },
  a: { x: -5, y: 0 },
  arrowleft: { x: -5, y: 0 },
  d: { x: 5, y: 0 },
  arrowright: { x: 5, y: 0 },
};

export function CreationExplorerScreen() {
  return (
    <ArchiveAccess>
      {(snapshot) => <AuthenticatedExplorer snapshot={snapshot} />}
    </ArchiveAccess>
  );
}

const checkpointRepository = createCreationCheckpointRepository(
  async (name, args) => getSupabaseBrowserClient().rpc(name, args),
);

const checkpointFailureMessage = (failure?: CreationCheckpointReadFailure) => {
  if (!failure) return 'Confira sua conexão e tente consultar novamente.';
  const http = failure.status ? `HTTP ${failure.status}` : undefined;
  const code = failure.code ? `código ${failure.code}` : undefined;
  const details = [http, code].filter(Boolean).join(' · ');
  const suffix = details ? ` (${details})` : '';

  switch (failure.kind) {
    case 'rpc-unavailable':
      return `A API do Supabase não encontrou a RPC de checkpoints${suffix}. Tente novamente; se persistir, a publicação da função precisa ser verificada.`;
    case 'revision-unavailable':
      return 'A revisão autorizada da Criação mudou ou está indisponível. Recarregue a Jornada para obter o estado atual.';
    case 'session':
      return `O Supabase não confirmou a sessão desta conta${suffix}. Entre novamente e tente consultar os checkpoints.`;
    case 'traveler-authorization':
      return `O Supabase recusou o acesso deste Viajante${suffix}. Confirme a conta e o Viajante ativo e tente novamente.`;
    case 'network':
      return 'A consulta não recebeu resposta HTTP. Confira a conexão e tente novamente.';
    case 'http':
      return `O Supabase respondeu com uma falha na consulta${suffix}. Tente novamente.`;
    default:
      return `A resposta da RPC de checkpoints não corresponde ao contrato${suffix}. Tente novamente.`;
  }
};

function AuthenticatedExplorer({ snapshot }: { snapshot: ArchiveSnapshot }) {
  if (
    process.env.NEXT_PUBLIC_CREATION_CHECKPOINTS !== 'true' ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') !==
      'https://wkdvdzfkbwvhyjmamrsg.supabase.co'
  )
    return <DemoExplorer snapshot={snapshot} />;
  const accountId = getCurrentOnlineUserId();
  if (!accountId) return <DemoExplorer snapshot={snapshot} />;
  return (
    <CheckpointExplorer
      accountId={accountId}
      key={snapshot.traveler.id + ':' + getOnlineSessionRevision()}
      snapshot={snapshot}
    />
  );
}

export function CheckpointExplorer(props: CheckpointExplorerProps) {
  return (
    <CheckpointSession
      key={props.accountId + ':' + props.snapshot.traveler.id}
      {...props}
    />
  );
}

type CheckpointExplorerProps = {
  accountId: string;
  snapshot: ArchiveSnapshot;
  repository?: typeof checkpointRepository;
};

function CheckpointSession({
  snapshot,
  accountId,
  repository = checkpointRepository,
}: CheckpointExplorerProps) {
  const [initial, setInitial] = useState<CreationCheckpointSnapshot | null>();
  const [failed, setFailed] = useState(false);
  const [readFailure, setReadFailure] = useState<CreationCheckpointReadFailure>();
  const [content, setContent] = useState<CreationContentManifest>();
  const [contentError, setContentError] = useState('');
  const [hasPendingQuiz, setHasPendingQuiz] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const id = snapshot.traveler.id;
  useEffect(() => {
    let active = true;
    try {
      discardPendingQuizForOtherTraveler(accountId, id);
    } catch {
      // An unavailable store is handled when a quiz is submitted.
    }
    repository.read(id).then(
      async (progress) => {
        if (!active) return;
        if (!progress.available) {
          setInitial(progress);
          setReadFailure(undefined);
          return;
        }
        let parsed: CreationContentManifest;
        try {
          if (!progress.manifestText || !progress.manifestHash)
            throw new Error('Published content is missing.');
          parsed = parseCreationManifestText(
            progress.manifestText,
            progress.revision,
          );
          if (
            (await creationManifestId(progress.manifestText)) !==
            progress.manifestHash
          )
            throw new Error('Published content integrity mismatch.');
        } catch {
          if (!active) return;
          setContent(undefined);
          setContentError(
            'O conteúdo publicado não pôde ser validado. Recarregue a revisão autorizada.',
          );
          setInitial(progress);
          return;
        }
        if (!active) return;
        setContent(parsed);
        setContentError('');
        setReadFailure(undefined);
        const scope = JSON.stringify([
          accountId,
          id,
          progress.revision,
          progress.manifestHash,
        ]);
        try {
          if (progress.available)
            setHasPendingQuiz(Boolean(readPendingQuiz(scope)));
          else {
            invalidatePendingQuiz();
            setHasPendingQuiz(false);
          }
        } catch {
          // Optional browser storage does not authorize checkpoints.
        }
        setInitial(progress);
      },
      (error: unknown) => {
        if (!active) return;
        const failure = error instanceof CreationCheckpointReadFailure
          ? error
          : new CreationCheckpointReadFailure(error);
        setReadFailure(failure);
        if (failure instanceof CreationCheckpointUnavailable) setInitial(null);
        else setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [accountId, id, attempt, repository]);
  if (failed || initial === null)
    return (
      <section>
        <p role="alert">
          Não foi possível consultar os checkpoints. {checkpointFailureMessage(readFailure)}
        </p>
        <button
          onClick={() => {
            setFailed(false);
            setInitial(undefined);
            setReadFailure(undefined);
            setAttempt(attempt + 1);
          }}
        >
          Tentar novamente
        </button>
        <CreationExplorerView traveler={snapshot.traveler} explorationOnly />
      </section>
    );
  if (initial === undefined)
    return <p role="status">Consultando checkpoints da Criação…</p>;
  if (!initial || !initial.available)
    return <DemoExplorer snapshot={snapshot} />;
  if (contentError || !content)
    return (
      <section>
        <p role="alert">{contentError || 'Manifesto autorizado indispon?vel.'}</p>
        <button
          type="button"
          onClick={() => {
            setContentError('');
            setInitial(undefined);
            setAttempt((value) => value + 1);
          }}
        >
          Recarregar conte?do autorizado
        </button>
      </section>
    );
  return (
    <CreationExplorerView
      key={initial.revision}
      traveler={snapshot.traveler}
      remote={{ initial, content, repository, accountId, hasPendingQuiz }}
    />
  );
}

function DemoExplorer({ snapshot }: { snapshot: ArchiveSnapshot }) {
  return (
    <CreationExplorerView traveler={snapshot.traveler} />
  );
}

export function CreationExplorerView({
  traveler,
  remote,
  explorationOnly = false,
}: {
  traveler: ArchiveSnapshot['traveler'];
  explorationOnly?: boolean;
  remote?: {
    initial: CreationCheckpointSnapshot;
    content?: CreationContentManifest;
    accountId: string;
    hasPendingQuiz?: boolean;
    repository: typeof checkpointRepository;
  };
}) {
  const initialDayIndex = Math.min(
    remote?.initial.completedDays.length ?? 0,
    (remote?.content ?? CREATION_CONTENT_V1).days.length - 1,
  );
  const [dayIndex, setDayIndex] = useState(initialDayIndex);
  const [unavailable3DDays, setUnavailable3DDays] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const playDayOne = useRef<(() => boolean) | null>(null);
  const [requestedMarker, setRequestedMarker] = useState<{ id: string; nonce: number }>();
  const markerRequestNonce = useRef(0);
  const [position, setPosition] = useState<Point>(START);
  const [message, setMessage] = useState(
    'Explore o Dia 1 e encontre o Marco da Luz.',
  );
  const [answer, setAnswer] = useState<number>();
  const [visited, setVisited] = useState<readonly string[]>([]);
  const [observations, setObservations] = useState<readonly CreationObservation[]>([]);
  const visitedMarkerIds = useRef(new Set<string>());
  const [feedback, setFeedback] = useState<'retry' | 'correct'>();
  const [saved, setSaved] = useState(remote?.initial);
  const [savingDay, setSavingDay] = useState(false);
  const [challengePanelOpen, setChallengePanelOpen] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [submissionUncertain, setSubmissionUncertain] = useState(false);
  const dayRequest = useRef(false);
  const [attemptRejected, setAttemptRejected] = useState(false);
  const [pendingDayAnswer, setPendingDayAnswer] = useState<number>();
  const [quizLimitReached, setQuizLimitReached] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [checkpointError, setCheckpointError] = useState<'read' | 'revision'>();
  const [checkpointReadFailure, setCheckpointReadFailure] = useState<CreationCheckpointReadFailure>();
  const [pendingQuiz, setPendingQuiz] = useState(
    remote?.hasPendingQuiz ?? false,
  );
  const quizRequest = useRef(false);
  const mounted = useRef(false);
  const readGeneration = useRef(0);
  const repository = remote?.repository;
  const manifestHash = remote?.initial.manifestHash;
  const revision = remote?.initial.revision;
  const content = remote?.content ?? CREATION_CONTENT_V1;
  const days = content.days;
  const quiz = useMemo(() => creationQuizFromManifest(content), [content]);
  const quizScope =
    remote &&
    JSON.stringify([remote.accountId, traveler.id, revision, manifestHash]);
  const completedDays = saved?.completedDays.length ?? 0;
  const harmonyUnlocked = Boolean(remote && completedDays === days.length);
  const [harmonyStarted, setHarmonyStarted] = useState(false);
  const [section, setSection] = useState<
    'harmony' | 'quiz' | 'summary' | 'video' | 'finale' | null
  >(null);
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [objectivesOpen, setObjectivesOpen] = useState(false);
  const browserGraphics = useSyncExternalStore(
    subscribeToBrowser,
    browserGraphicsSnapshot,
    serverWebGL2Snapshot,
  );
  const [discoveries, setDiscoveries] = useState<readonly string[]>([]);
  const [quizAttempt, setQuizAttempt] = useState(0);
  const [quizResult, setQuizResult] = useState<{
    attempt: number;
    answers: QuizAnswers;
    score?: 5 | null;
  }>();
  const stage = useRef<HTMLDivElement>(null);
  const playArea = useRef<HTMLElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const objectivesButton = useRef<HTMLButtonElement>(null);
  const objectivesHeading = useRef<HTMLHeadingElement>(null);
  const challengeDialog = useRef<HTMLElement>(null);
  const challengeTrigger = useRef<HTMLButtonElement | null>(null);
  const confirmationDialog = useRef<HTMLDivElement>(null);
  const confirmationButton = useRef<HTMLButtonElement>(null);
  const returnToDay = useRef(false);
  const focusExploration = useCallback(() => {
    (stage.current ?? playArea.current?.querySelector<HTMLElement>(
      '[aria-label="Exploração 3D do Dia 1"]',
    ))?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (challengePanelOpen && !diaryOpen && !section) {
      if (confirmationOpen) confirmationButton.current?.focus();
      else challengeDialog.current?.focus();
    } else if (diaryOpen || section) {
      const current = pages.current?.querySelector('[data-current="true"]');
      const heading =
        current?.querySelector<HTMLElement>('#creation-question') ??
        current?.querySelector<HTMLElement>('h2');
      heading?.focus();
    } else if (returnToDay.current) {
      returnToDay.current = false;
      const trigger = challengeTrigger.current;
      challengeTrigger.current = null;
      if (trigger?.isConnected && !trigger.hidden) trigger.focus({ preventScroll: true });
      else focusExploration();
    }
  }, [challengePanelOpen, confirmationOpen, diaryOpen, section, focusExploration]);

  const day = days[dayIndex]!;
  const dayNumber = dayIndex + 1;
  const dayConfirmed = Boolean(saved?.completedDays.includes(dayNumber));
  const attemptConsumed = attemptRejected || Boolean(saved?.consumedDays?.includes(dayNumber));
  const serverEvaluationEligible = !explorationOnly && !submissionUncertain && (!remote ||
    (completedDays === dayIndex && !attemptConsumed &&
      (saved?.consumedDays !== undefined || Boolean(checkpointError))));
  const canEvaluate = serverEvaluationEligible && !checkpointError &&
    (!remote || saved?.consumedDays !== undefined);
  const canRender3D = browserGraphics === 'available' && !unavailable3DDays.has(dayNumber);
  const dayOne3D = dayNumber === 1 && canRender3D;
  const daysTwoToSeven3D = dayNumber > 1 && canRender3D;
  const waitingForBrowserGraphics = browserGraphics === 'pending';
  const study = dayOne3D && !remote ? DAY_ONE_STUDY : null;
  const challengeOpen = day.markers.every(({ id }) =>
    visited.includes(id),
  );
  const challengeActionLabel = !challengeOpen ? undefined
    : dayConfirmed ? 'Ver conclusão do dia'
    : attemptConsumed ? 'Revisar desafio bíblico'
    : submissionUncertain || (serverEvaluationEligible && checkpointError) ? 'Consultar avaliação'
    : canEvaluate ? 'Abrir desafio bíblico'
    : undefined;
  const objectiveMessage = dayNumber !== 1 || !challengeOpen ? message
    : dayConfirmed ? 'Conclusão oficial registrada.'
    : attemptConsumed ? 'Marco visitado. Você pode revisar o desafio bíblico.'
    : challengeActionLabel === 'Abrir desafio bíblico' ? 'Marco visitado. O desafio bíblico está disponível.'
    : explorationOnly ? 'Marco visitado. A avaliação oficial está indisponível neste modo.'
    : 'Marco visitado. Consulte o estado da avaliação em Objetivos.';
  const points = day.markers;
  const nearby = points.find(
    ({ id, point }) => (!id || !visited.includes(id)) && pointIsNear(position, point),
  );
  const observedMarkerIds = observations
    .filter(({ dayNumber: observedDay }) => observedDay === dayNumber)
    .map(({ markerId }) => markerId);
  const observeMarker = useCallback((markerId: string) => {
    if (!day.markers.some(({ id }) => id === markerId)) return;
    setObservations((current) =>
      recordCreationObservation(current, { dayNumber, markerId }),
    );
  }, [day.markers, dayNumber]);
  const observeAt = useCallback((point: Point) => {
    const marker = day.markers.find(
      ({ id, point: markerPoint }) =>
        !visited.includes(id) && pointIsNear(point, markerPoint),
    );
    if (marker) observeMarker(marker.id);
  }, [day.markers, observeMarker, visited]);

  async function verifyOfficialState() {
    if (!remote) return;
    setSaveError('Consultando o estado oficial da avaliação…');
    try {
      const state = await refreshRemote();
      if (state.completedDays.includes(dayNumber)) {
        setSubmissionUncertain(false);
        setFeedback('correct');
        setSaveError('O servidor confirmou a conclusão deste dia.');
      } else if (state.consumedDays?.includes(dayNumber)) {
        setSubmissionUncertain(false);
        setAttemptRejected(true);
        setSaveError('O servidor confirmou que a tentativa foi registrada. Revise a passagem bíblica.');
      } else if (state.consumedDays !== undefined) {
        setSubmissionUncertain(false);
        setSaveError('O servidor confirmou que esta tentativa não foi registrada. Revise sua resposta antes de confirmar novamente.');
      } else {
        setSubmissionUncertain(true);
        setSaveError('O servidor ainda não informa o estado das tentativas. Não envie outra resposta agora.');
      }
    } catch (error) {
      const failure = error instanceof CreationCheckpointReadFailure
        ? error
        : new CreationCheckpointReadFailure(error);
      setCheckpointReadFailure(failure);
      setSubmissionUncertain(true);
      setSaveError(checkpointFailureMessage(failure));
    }
  }

  function openChallenge(event: MouseEvent<HTMLButtonElement>) {
    challengeTrigger.current = event.currentTarget;
    setConfirmationOpen(false);
    setChallengePanelOpen(true);
  }

  const challengeAction = challengeActionLabel && (
    <button className={css.challengeEntry} type="button" aria-haspopup="dialog" onClick={openChallenge}>
      {challengeActionLabel}
    </button>
  );

  useEffect(() => {
    if (objectivesOpen) objectivesHeading.current?.focus();
  }, [objectivesOpen]);

  function closeChallenge(restoreFocus = true) {
    if (savingDay) return;
    setConfirmationOpen(false);
    setChallengePanelOpen(false);
    returnToDay.current = restoreFocus;
    if (!restoreFocus) challengeTrigger.current = null;
  }

  function trapChallengeTab(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab') return;
    event.stopPropagation();
    const scope = confirmationOpen ? confirmationDialog.current : challengeDialog.current;
    const focusable = scope?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]',
    );
    if (!focusable?.length) {
      event.preventDefault();
      scope?.focus();
      return;
    }
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  useEffect(() => {
    if (!diaryOpen && !section && !objectivesOpen && !challengePanelOpen && !confirmationOpen) return;
    const closePanels = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmationOpen) {
        if (savingDay) return;
        setConfirmationOpen(false);
      } else if (challengePanelOpen) {
        if (savingDay) return;
        returnToDay.current = true;
        setChallengePanelOpen(false);
      }
      if (diaryOpen) returnToDay.current = true;
      if (diaryOpen) setDiaryOpen(false);
      if (section) setSection(null);
      if (objectivesOpen) {
        setObjectivesOpen(false);
        if (!challengePanelOpen && !diaryOpen && !section) {
          if (dayOne3D) focusExploration();
          else objectivesButton.current?.focus();
        }
      }
      event.preventDefault();
    };
    window.addEventListener('keydown', closePanels);
    return () => window.removeEventListener('keydown', closePanels);
  }, [diaryOpen, section, objectivesOpen, challengePanelOpen, confirmationOpen, savingDay, dayOne3D, focusExploration]);

  function markSceneUnavailable(failedDay: number) {
    setUnavailable3DDays((current) => {
      const next = new Set(current);
      next.add(failedDay);
      return next;
    });
  }
  function changeScene(next: number) {
    if (dayRequest.current) return;
    returnToDay.current = false;
    challengeTrigger.current = null;
    setChallengePanelOpen(false);
    setConfirmationOpen(false);
    setSubmissionUncertain(false);
    setSaveError('');
    setDayIndex(next);
    setRequestedMarker(undefined);
    setPosition(START);
    visitedMarkerIds.current = new Set();
    setVisited([]);
    setAnswer(undefined);
    setPendingDayAnswer(undefined);
    setAttemptRejected(false);
    setFeedback(undefined);
    setMessage(days[next].objective);
    returnToDay.current = true;
    stage.current?.focus();
  }

  function interact() {
    if (nearby) activate(nearby.point);
    else
      setMessage('Contorne o obstáculo e aproxime-se do ponto de interação.');
  }

  function activate(point: Point) {
    const marker = day.markers.find((entry) => entry.point === point);
    if (!marker) return;
    activateMarker(marker.id);
  }

  function activateMarker(markerId: string) {
    const marker = day.markers.find((entry) => entry.id === markerId);
    if (!marker || visitedMarkerIds.current.has(marker.id)) return;
    observeMarker(marker.id);
    visitedMarkerIds.current.add(marker.id);
    setVisited([...visitedMarkerIds.current]);
    const remaining = day.markers.filter(
      ({ id }) => !visitedMarkerIds.current.has(id),
    ).length;
    if (!remaining) {
      setDiscoveries((current) =>
        current.includes(day.id) ? current : [...current, day.id],
      );
    }
    setMessage(
      remaining
        ? `${marker.label}: ${marker.note} Faltam ${remaining} de ${day.markers.length} marcos.`
        : remote || explorationOnly
          ? 'Confira a avaliação no painel de objetivos.'
          : `Desafio do Dia ${dayNumber} disponível no painel de objetivos.`,
    );
  }

  function visitAccessiblePoint(point: Point) {
    const marker = day.markers.find((entry) => entry.point === point);
    if (marker) observeMarker(marker.id);
    if (daysTwoToSeven3D && marker) {
      markerRequestNonce.current += 1;
      setRequestedMarker({ id: marker.id, nonce: markerRequestNonce.current });
      return;
    }
    if (dayOne3D) {
      if (!challengeOpen && !playDayOne.current?.()) {
        setMessage('Aguarde a cena ficar disponível e selecione o Marco da Luz novamente.');
      }
      return;
    }
    activate(point);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.target !== event.currentTarget ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const key = event.key.toLowerCase();
    const delta = Object.hasOwn(KEYS, key) ? KEYS[key] : undefined;
    if (delta) {
      event.preventDefault();
      const next = movePoint(position, { x: position.x + delta.x, y: position.y + delta.y });
      setPosition(next);
      observeAt(next);
    } else if ((key === 'e' || key === 'enter') && !event.repeat) {
      event.preventDefault();
      interact();
    }
  }

  function handleFloorClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest('button'))
      return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const destination = {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    };
    const next = movePoint(position, destination);
    setPosition(next);
    observeAt(next);
    event.currentTarget.focus({ preventScroll: true });
  }

  function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !day || !challengeOpen || answer === undefined || dayRequest.current ||
      confirmationOpen || !canEvaluate
    )
      return;
    if (!remote) {
      setFeedback(answer === (study ?? CREATION_DEMO_FEEDBACK[day.id]).correctIndex ? 'correct' : 'retry');
      return;
    }
    setConfirmationOpen(true);
  }

  async function confirmOfficialAnswer() {
    const selectedAnswer = answer;
    if (
      !remote || selectedAnswer === undefined || !challengeOpen ||
      !canEvaluate || dayRequest.current
    )
      return;
    dayRequest.current = true;
    setPendingDayAnswer(selectedAnswer);
    setSavingDay(true);
    setFeedback(undefined);
    setSaveError('');
    let submissionStarted = false;
    try {
      const current = await refreshRemote();
      if (
        current.consumedDays === undefined ||
        current.consumedDays.includes(dayNumber) ||
        current.completedDays.length !== dayIndex
      ) {
        setPendingDayAnswer(undefined);
        return;
      }
      submissionStarted = true;
      const result = await remote.repository.submitDay(
        traveler.id,
        remote.initial.revision,
        dayNumber,
        selectedAnswer + 1,
      );
      if (result.completed) {
        const state = await refreshRemote();
        if (!state.completedDays.includes(dayNumber))
          throw new Error('Checkpoint missing');
      }
      setPendingDayAnswer(undefined);
      setAttemptRejected(!result.completed);
      setFeedback(result.completed ? 'correct' : 'retry');
    } catch (error) {
      setPendingDayAnswer(undefined);
      if (error instanceof CreationAttemptLimitReached) {
        setAttemptRejected(true);
        await refreshRemote().catch(() => {});
        return;
      }
      if (!submissionStarted) {
        setSaveError('N\u00e3o foi poss\u00edvel confirmar os dados atuais do checkpoint. Consulte o estado oficial antes de tentar novamente.');
        return;
      }
      setSubmissionUncertain(true);
      await verifyOfficialState();
    } finally {
      dayRequest.current = false;
      setSavingDay(false);
      setPendingDayAnswer(undefined);
      setConfirmationOpen(false);
    }
  }

  const refreshRemote = useCallback(async () => {
    if (!repository || !manifestHash)
      throw new Error('Checkpoint mode unavailable');
    const generation = ++readGeneration.current;
    const current = () =>
      mounted.current && readGeneration.current === generation;
    try {
      const state = await repository.read(traveler.id);
      if (!current()) throw new Error('Checkpoint read superseded');
      if (
        !state.available ||
        state.revision !== revision ||
        state.manifestHash !== manifestHash
      ) {
        try {
          if (quizScope) clearPendingQuiz(quizScope);
        } catch {
          // The server result still invalidates the view when storage is blocked.
        }
        setPendingQuiz(false);
        throw new CreationCheckpointReadFailure(undefined, 'revision-unavailable');
      }
      setSaved(state);
      setCheckpointError(undefined);
      setCheckpointReadFailure(undefined);
      return state;
    } catch (error) {
      if (!current()) throw error;
      const failure = error instanceof CreationCheckpointReadFailure
        ? error
        : new CreationCheckpointReadFailure(error);
      setSection(null);
      setHarmonyStarted(false);
      setQuizResult(undefined);
      setQuizAttempt(0);
      setCheckpointReadFailure(failure);
      setCheckpointError(failure.kind === 'revision-unavailable' ? 'revision' : 'read');
      throw error;
    }
  }, [repository, manifestHash, revision, traveler.id, quizScope, setSection, setQuizAttempt]);

  useEffect(() => {
    if (!repository) return;
    readGeneration.current++;
    mounted.current = true;
    const recheck = () => {
      if (document.visibilityState !== 'hidden')
        void refreshRemote().catch(() => {});
    };
    window.addEventListener('focus', recheck);
    window.addEventListener('pageshow', recheck);
    document.addEventListener('visibilitychange', recheck);
    const timer = window.setInterval(recheck, 30_000);
    return () => {
      mounted.current = false;
      window.removeEventListener('focus', recheck);
      window.removeEventListener('pageshow', recheck);
      document.removeEventListener('visibilitychange', recheck);
      window.clearInterval(timer);
    };
  }, [repository, refreshRemote]);

  async function verifyHarmony(order: number[]) {
    if (!remote || !manifestHash) return false;
    const state = await refreshRemote();
    if (state.completedDays.length !== 7) return false;
    try {
      const result = await remote.repository.submitHarmony(
        traveler.id,
        state.revision,
        order,
      );
      return result.completed && (await refreshRemote()).harmonyCompleted;
    } catch (error) {
      await refreshRemote().catch(() => {});
      throw error;
    }
  }

  async function recordQuiz(answers: number[], displayAnswers?: QuizAnswers) {
    if (!repository || !quizScope || !manifestHash || quizRequest.current)
      return false;
    quizRequest.current = true;
    try {
      const current = await refreshRemote();
      if (!current.harmonyCompleted) return false;
      const pending = preparePendingQuiz(quizScope, answers);
      setPendingQuiz(true);
      const result = await repository.submitQuiz(
        traveler.id,
        current.revision,
        pending.id,
        pending.answers,
      );
      if (
        result.attemptId !== pending.id ||
        result.revision !== current.revision
      )
        throw new Error('Quiz receipt mismatch');
      await refreshRemote();
      clearPendingQuiz(quizScope, pending.id);
      setPendingQuiz(false);
      setQuizResult({
        attempt: quizAttempt,
        answers: displayAnswers ?? {},
        score: result.score,
      });
      setSection('summary');
      return true;
    } catch (error) {
      if (error instanceof CreationAttemptLimitReached) {
        setQuizLimitReached(true);
        setPendingQuiz(false);
        try {
          clearPendingQuiz(quizScope);
        } catch {
          // Storage cannot change the server quota.
        }
      }
      await refreshRemote().catch(() => {});
      return false;
    } finally {
      quizRequest.current = false;
    }
  }

  async function submitQuiz(answers: QuizAnswers) {
    if (!remote) {
      setQuizResult({ attempt: quizAttempt, answers });
      setSection('summary');
      return true;
    }
    const indices = quiz.map(
      (question) =>
        question.options.findIndex(
          (option) => option.id === answers[question.id],
        ) + 1,
    );
    return recordQuiz(indices, answers);
  }

  async function resumeQuiz() {
    if (!quizScope || !pendingQuiz) return;
    try {
      const pending = readPendingQuiz(quizScope);
      if (pending && !(await recordQuiz(pending.answers)))
        setSaveError('Não foi possível confirmar a tentativa pendente.');
    } catch {
      setSaveError('Não foi possível recuperar a tentativa pendente.');
    }
  }

  async function openHarmony() {
    if (remote) {
      const state = await refreshRemote().catch(() => undefined);
      if (state?.completedDays.length !== 7) return;
    }
    setHarmonyStarted(true);
    setSection('harmony');
  }

  async function openQuiz(repeat = false) {
    const state = remote
      ? await refreshRemote().catch(() => undefined)
      : undefined;
    if (remote && !state?.harmonyCompleted) return;
    if (remote && pendingQuiz) return resumeQuiz();
    setQuizAttempt((attempt) => (repeat ? attempt + 1 : Math.max(1, attempt)));
    setSection(
      !repeat &&
        ((state && state.quizAttempts > 0 && quizAttempt === 0) ||
          (quizResult && quizResult.attempt === quizAttempt))
        ? 'summary'
        : 'quiz',
    );
  }

  return (
    <article className={css.page}>
      <Link className={css.back} href="/journey">
        ← Voltar à Jornada
      </Link>
      <header className={css.header}>
        <p className={css.eyebrow}>
          {remote
            ? 'Checkpoints da Criação'
            : explorationOnly
              ? 'Exploração da Criação'
              : 'Demonstração local · sem progresso oficial'}
        </p>
        <h1>Dia {dayNumber} — {day.title}</h1>
      </header>
      <div className={css.notice} role="note">
        {checkpointError
          ? `Última confirmação do servidor: ${completedDays} de 7. A avaliação oficial permanece bloqueada até uma nova consulta bem-sucedida.`
          : explorationOnly
            ? 'Progresso oficial temporariamente indisponível.'
          : remote
            ? `Dias confirmados pelo servidor: ${completedDays} de 7. Continuando no Dia ${dayNumber}.`
            : 'A demonstração sempre começa no Dia 1 e reinicia ao atualizar a página ou trocar de dispositivo. As respostas locais não geram progresso oficial.'}
      </div>
      <div className={css.layout} hidden={diaryOpen || section !== null} inert={challengePanelOpen}>
        <section ref={playArea} className={css.playArea} aria-label="Exploração">
          {waitingForBrowserGraphics ? (
            <p role="status">Preparando o mundo da Criação…</p>
          ) : dayOne3D ? (
            <>
              <CreationDayOne
                appearance={traveler.appearance}
                identity={traveler.avatar}
                cinematicRef={playDayOne}
                completed={Boolean(challengeOpen)}
                onObserveMarker={() => observeMarker(day.markers[0]!.id)}
                onObservationEnd={(result) => {
                  if (result === 'finished') activate(day.markers[0].point);
                  else setMessage('Observação interrompida. Observe o Marco da Luz até o fim para liberar o próximo objetivo.');
                }}
                onUnavailable={() => {
                  markSceneUnavailable(1);
                  if (!challengeOpen) setMessage('A cena 3D ficou indisponível. Use o mapa ou o Marco da Luz em Objetivos para continuar.');
                  if (!remote) {
                    setAnswer(undefined);
                    setFeedback(undefined);
                  }
                }}
              />
              <p className={css.controls}>WASD para mover · Shift para correr · Arraste o mouse para olhar · E para interagir</p>
            </>
          ) : daysTwoToSeven3D ? (
            <>
              <CreationDays3D
                key={dayNumber}
                dayNumber={dayNumber as 2 | 3 | 4 | 5 | 6 | 7}
                title={day.title}
                reference={day.reference}
                markers={day.markers}
                appearance={traveler.appearance}
                identity={traveler.avatar}
                completedMarkers={visited}
                observedMarkerIds={observedMarkerIds}
                requestedMarker={requestedMarker}
                onObserveMarker={observeMarker}
                onCompleteMarker={(id) => {
                  activateMarker(id);
                  setRequestedMarker(undefined);
                }}
                onUnavailable={() => {
                  markSceneUnavailable(dayNumber);
                  setRequestedMarker(undefined);
                  if (!remote) {
                    setAnswer(undefined);
                    setFeedback(undefined);
                  }
                }}
              />
              <p className={css.controls}>WASD para mover · Shift para correr · Arraste o mouse para olhar · E para interagir</p>
            </>
          ) : <>
          <div
            className={css.stage}
            data-area={day.id}
            ref={stage}
            tabIndex={0}
            role="group"
            aria-label={`Exploração do Dia ${dayNumber}`}
            aria-describedby="explorer-controls"
            onKeyDown={handleKeyDown}
            onClick={handleFloorClick}
          >
            <div key={dayNumber} className={css.sceneWash} aria-hidden="true" />
            <div className={css.horizon} aria-hidden="true" />
            <h2 className={css.sceneTitle}>
              Dia {dayNumber} — {day.title}
            </h2>
            <div className={css.light} aria-hidden="true">
              {dayNumber > 1 && day.motifs}
            </div>
            {points.map(({ id, point, label, symbol }) => (
              <button
                key={id ?? label}
                type="button"
                className={css.poi}
                data-nearby={nearby?.point === point}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                aria-label={label}
                onClick={() => {
                  if (pointIsNear(position, point)) activate(point);
                  else {
                    const next = movePoint(position, point);
                    setPosition(next);
                    observeAt(next);
                    stage.current?.focus({ preventScroll: true });
                    setMessage(
                      'Use Interagir quando estiver perto ou contorne o obstáculo.',
                    );
                  }
                }}
              >
                {symbol}
                <span>
                  {label}
                  {id && visited.includes(id) ? ' ✓' : ''}
                </span>
              </button>
            ))}
            <div className={css.barrier} aria-hidden="true" />
            <div
              data-testid="traveler-position"
              className={css.avatar}
              style={{ left: `${position.x}%`, top: `${position.y}%` }}
            >
              <AvatarRuntime
                traveler={traveler}
                mode="thumbnail"
                label={`Viajante ${traveler.name}`}
              />
            </div>
          </div>
          <p className={css.controls} id="explorer-controls">
            Com o mapa em foco, use WASD ou setas. Também é possível clicar ou
            tocar no chão. Perto de um marco, use E, Enter ou Interagir.
          </p>
          <div className={css.actions}>
            <button className={css.touchInteract} onClick={interact}>
              {nearby ? `Interagir · ${nearby.label}` : 'Interagir'}
            </button>
            {nearby && (
              <span className={css.nearby} role="status" aria-live="polite">
                {observedMarkerIds.includes(nearby.id)
                  ? `Ponto de observação percebido nesta sessão: ${nearby.label}. E para interagir.`
                  : `${nearby.label} ao alcance · E para interagir`}
              </span>
            )}
            <button type="button" onClick={() => setDiaryOpen(true)}>
              Abrir Diário Bíblico
            </button>
          </div>
          </>}
          <p className={css.observationStatus} role="status" aria-label="Observações locais desta sessão" aria-live="polite" aria-atomic="true">
            Observações locais nesta sessão: {observedMarkerIds.length} de {day.markers.length}. Elas não concluem marcos nem liberam a avaliação.
          </p>
        </section>
        <nav className={css.gameHud} aria-label="Controles da exploração" data-objectives-open={objectivesOpen} data-day-one-3d={dayOne3D} data-challenge-available={Boolean(challengeAction && !objectivesOpen)}>
          <Link href="/journey">← Jornada</Link>
          <span className={css.hudInfo}>
            <strong>Dia {dayNumber} — {day.title}</strong>
            <small>{day.reference} · {visited.length}/{points.length} marcos</small>
            <small role="status" aria-live="polite">{dayNumber === 1 ? objectiveMessage : nearby ? `${nearby.label} ao alcance · E para interagir` : objectiveMessage}</small>
          </span>
          {nearby && <span className={css.hudPrompt} role="status" aria-live="polite">E — Interagir: {nearby.label}</span>}
          {!objectivesOpen && challengeAction}
          <button ref={objectivesButton} type="button" aria-controls="creation-objectives" aria-expanded={objectivesOpen} onClick={() => {
            setObjectivesOpen(!objectivesOpen);
            if (objectivesOpen && dayOne3D) focusExploration();
          }}>
            {objectivesOpen ? 'Fechar objetivos' : 'Objetivos'}
          </button>
          <button type="button" onClick={() => setDiaryOpen(true)}>Diário</button>
        </nav>
        <aside id="creation-objectives" className={css.panel} hidden={!objectivesOpen}>
          <h2 ref={objectivesHeading} tabIndex={-1}>Objetivo do dia</h2>
          <p className={css.objective} role="status">
            {objectiveMessage}
          </p>
          {objectivesOpen && challengeAction}
          <>
            <p>
              <a href={creationPassageUrl(day.passage)}>
                Ler {day.reference} (NVI)
              </a>
            </p>
            <p>A paisagem e os marcos são recursos fictícios do jogo.</p>
            {day.markers.some(
              ({ id, note }) => note && visited.includes(id),
            ) && (
              <ul
                className={css.dayList}
                aria-label="Notas dos marcos visitados"
              >
                {day.markers
                  .filter(
                    ({ id, note }) => note && visited.includes(id),
                  )
                  .map(({ id, label, note }) => (
                    <li key={id}>
                      <strong>{label}.</strong> {note}
                    </li>
                  ))}
              </ul>
            )}
          </>
          {remote && (checkpointError || saved?.consumedDays === undefined) && (
            <div>
              <p role="alert">
                {checkpointError === 'revision'
                  ? checkpointFailureMessage(checkpointReadFailure)
                  : checkpointError === 'read'
                    ? checkpointFailureMessage(checkpointReadFailure)
                    : 'O servidor ainda não informa o estado das tentativas oficiais. Você pode continuar explorando.'}
              </p>
              {checkpointError === 'revision' ? (
                <button type="button" onClick={() => window.location.reload()}>
                  Recarregar a Jornada
                </button>
              ) : (
                <button type="button" onClick={() => void refreshRemote().catch(() => {})}>
                  Tentar novamente
                </button>
              )}
            </div>
          )}
          {remote && !dayConfirmed && attemptConsumed && (
            <p role="status">
              {feedback === 'retry' && 'Sua resposta foi incorreta. '}
              Você já utilizou sua tentativa oficial neste dia. Ainda pode explorar a história e revisar a passagem bíblica. Uma nova avaliação dependerá de uma revisão autorizada.
            </p>
          )}
          {dayConfirmed && (
            <div>
              <p role="status">
                {feedback === 'correct' && 'Resposta correta. '}
                Dia concluído e confirmado pelo servidor.
              </p>
              {dayNumber < days.length && (
                <button type="button" onClick={() => changeScene(dayNumber)}>
                  Prosseguir para o Dia {dayNumber + 1}
                </button>
              )}
            </div>
          )}
          {!remote && !explorationOnly && (
            <p className={css.pending}>
              Atividade demonstrativa. Conteúdo aguardando revisão editorial.
            </p>
          )}
          <h3>Navegação acessível</h3>
          <ul className={css.poiList} aria-label="Navegação acessível">
            {points.map(({ id, label, point }) => (
              <li key={id ?? label}>
                <button onClick={() => visitAccessiblePoint(point)}>
                  {label}
                  {id && visited.includes(id) ? ' · Visitado' : ''}
                </button>
              </li>
            ))}
          </ul>
          {remote && harmonyUnlocked && dayConfirmed && (
            <button type="button" onClick={() => void openHarmony()}>
              Abrir Harmonia da Criação
            </button>
          )}
        </aside>
      </div>
      {challengePanelOpen && !diaryOpen && section === null && (
        <div className={css.challengeBackdrop}>
          <section
            ref={challengeDialog}
            className={css.challengeDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="creation-challenge-title"
            tabIndex={-1}
            onKeyDown={trapChallengeTab}
          >
            <button type="button" className={css.challengeClose} onClick={() => closeChallenge()} disabled={savingDay} aria-label="Fechar desafio">
              Fechar
            </button>
            <p className={css.challengeEyebrow}>Dia {dayNumber} · Desafio b&iacute;blico</p>
            <h2 id="creation-challenge-title">{day.title}</h2>
            <p className={css.challengeReference}>
              <a href={creationPassageUrl(day.passage)} target="_blank" rel="noreferrer">
                Ler {day.reference} (NVI)
              </a>
            </p>

            {confirmationOpen && remote && (
              <div className={css.challengeConfirmBackdrop}>
                <div
                  ref={confirmationDialog}
                  className={css.challengeConfirmation}
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="creation-answer-confirmation"
                  tabIndex={-1}
                  onKeyDown={trapChallengeTab}
                >
                  <h3 id="creation-answer-confirmation">Confirmar avalia&ccedil;&atilde;o</h3>
                  <p>{'Voc\u00ea deseja confirmar esta resposta? Esta avalia\u00e7\u00e3o permite apenas uma tentativa oficial para este dia e revis\u00e3o.'}</p>
                  {savingDay && <p role="status">{'Enviando e aguardando confirma\u00e7\u00e3o do servidor\u2026'}</p>}
                  <div className={css.challengeActions}>
                    <button type="button" disabled={savingDay} onClick={() => setConfirmationOpen(false)}>Cancelar</button>
                    <button ref={confirmationButton} type="button" disabled={savingDay || submissionUncertain} onClick={() => void confirmOfficialAnswer()}>
                      {savingDay ? 'Aguardando servidor\u2026' : 'Confirmar resposta'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {dayConfirmed ? (
              <div className={css.challengeComplete} role="status">
                <span aria-hidden="true">{'\u2713'}</span>
                <h3>Dia conclu&iacute;do</h3>
                <p>Checkpoint confirmado pelo servidor · {day.reference}.</p>
                {dayNumber < days.length ? (
                  <button type="button" onClick={() => changeScene(dayNumber)}>Pr&oacute;ximo Dia</button>
                ) : remote && harmonyUnlocked ? (
                  <button type="button" onClick={() => { closeChallenge(false); void openHarmony(); }}>Continuar para a Harmonia</button>
                ) : null}
              </div>
            ) : remote && attemptConsumed ? (
              <div className={css.challengeResult} role="status">
                <h3>{feedback === 'retry' ? 'Resposta incorreta' : 'Tentativa oficial utilizada'}</h3>
                <p>{feedback === 'retry' ? 'Resposta incorreta. A tentativa oficial foi consumida. Revise ' : 'A avalia\u00e7\u00e3o deste dia j\u00e1 foi registrada. Revise '}{day.reference}{' e os marcos no Di\u00e1rio B\u00edblico. O pr\u00f3ximo dia continua bloqueado at\u00e9 a conclus\u00e3o oficial.'}</p>
              </div>
            ) : submissionUncertain ? (
              <div className={css.challengeResult}>
                <p role="alert">{saveError || 'O resultado da avalia\u00e7\u00e3o ainda n\u00e3o foi confirmado. N\u00e3o envie outra resposta antes de consultar o servidor.'}</p>
                <button type="button" disabled={savingDay} onClick={() => void verifyOfficialState()}>Consultar estado oficial</button>
              </div>
            ) : remote && (checkpointError || saved?.consumedDays === undefined) ? (
              <div className={css.challengeResult}>
                <p role="alert">{saveError || checkpointFailureMessage(checkpointReadFailure)}</p>
                <button type="button" disabled={savingDay} onClick={() => void verifyOfficialState()}>Consultar estado oficial</button>
              </div>
            ) : challengeOpen && canEvaluate ? (
              <form
                className={css.dayOneChallenge}
                onSubmit={submitAnswer}
                tabIndex={-1}
                aria-label={remote ? 'Desafio da Cria\u00e7\u00e3o' : 'Desafio demonstrativo'}
              >
                <div className={css.dayOneChallengeHeader}>
                  <div className={css.dayOnePortrait}>
                    <AvatarRuntime traveler={traveler} mode="thumbnail" label={'Viajante ' + traveler.name} />
                  </div>
                  <p><strong>Desafio do Dia {dayNumber} · {day.title}</strong><span>{day.reference}</span></p>
                </div>
                <fieldset disabled={savingDay || submissionUncertain}>
                  <legend>{study?.question ?? day.question}</legend>
                  {(study?.options ?? day.options).map((option, index) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name="creation-answer"
                        checked={answer === index}
                        disabled={pendingDayAnswer !== undefined && pendingDayAnswer !== index}
                        onChange={() => {
                          setAnswer(index);
                          setFeedback(undefined);
                        }}
                      />
                      {option}
                    </label>
                  ))}
                  <button type="submit" disabled={answer === undefined || savingDay || submissionUncertain}>
                    Conferir resposta
                  </button>
                </fieldset>
                {saveError && <p role="alert" className={css.challengeError}>{saveError}</p>}
                {feedback === 'correct' && !remote && (
                  <div className={css.challengeResult} role="status">
                    <h3>Resposta correta</h3>
                    <p>{(study ?? CREATION_DEMO_FEEDBACK[day.id]).explanation} · {day.reference}</p>
                    <button type="button" onClick={() => dayNumber < days.length ? changeScene(dayNumber) : openHarmony()}>
                      {dayNumber < days.length ? 'Pr\u00f3ximo Dia ' + (dayNumber + 1) : 'Abrir Harmonia da Cria\u00e7\u00e3o'}
                    </button>
                  </div>
                )}
                {feedback === 'retry' && !remote && <p role="status" className={css.challengeResult}>{'Resposta incorreta. Revise '}{day.reference}{' e tente novamente na demonstra\u00e7\u00e3o.'}</p>}
              </form>
            ) : (
              <p role="status" className={css.challengeResult}>Explore os marcos deste dia para liberar o desafio.</p>
            )}
          </section>
        </div>
      )}
      {remote && pendingQuiz && (
        <div>
          <button type="button" onClick={resumeQuiz}>
            Retomar tentativa pendente do quiz
          </button>
          {saveError && <p role="status">{saveError}</p>}
        </div>
      )}
      <div ref={pages}>
        {section && !diaryOpen && (
          <nav
            className={`${css.actions} ${css.flowNav}`}
            aria-label="Navegação da Criação"
          >
            <button
              type="button"
              onClick={() => {
                returnToDay.current = true;
                setSection(null);
              }}
            >
              Voltar ao Dia {dayNumber}
            </button>
            {section !== 'harmony' && (
              <button type="button" onClick={openHarmony}>
                Voltar à Harmonia
              </button>
            )}
            <button type="button" onClick={() => setDiaryOpen(true)}>
              Abrir Diário Bíblico
            </button>
            {quizResult && section !== 'summary' && (
              <button type="button" onClick={() => setSection('summary')}>
                Ver resumo da Jornada
              </button>
            )}
          </nav>
        )}
        {harmonyStarted && (
          <div
            hidden={diaryOpen || section !== 'harmony'}
            data-current={!diaryOpen && section === 'harmony'}
          >
            <CreationHarmony
              onStartQuiz={() => void openQuiz()}
              verified={saved?.harmonyCompleted}
              onVerify={remote ? verifyHarmony : undefined}
              days={days}
            />
          </div>
        )}
        {quizAttempt > 0 && (
          <div
            hidden={diaryOpen || section !== 'quiz'}
            data-current={!diaryOpen && section === 'quiz'}
          >
            <CreationQuiz
              key={quizAttempt}
              onComplete={submitQuiz}
              remote={Boolean(remote)}
              questions={quiz}
              attemptLimitReached={quizLimitReached}
            />
          </div>
        )}
        {remote && saved && !diaryOpen && section === 'summary' && (
          <section data-current="true">
            <h2 tabIndex={-1}>Resultado do Quiz</h2>
            <p role="status">
              {(quizResult ? quizResult.score : saved.bestQuizScore) === 5
                ? '5 de 5 acertos.'
                : 'Tentativa registrada. A pontuação parcial fica reservada.'}
              Tentativas registradas: {saved.quizAttempts}.
            </p>
            <button disabled={quizLimitReached} onClick={() => void openQuiz(true)}>Repetir quiz</button>
          </section>
        )}
        {!remote && quizResult && !diaryOpen && section === 'summary' && (
          <div data-current="true">
            <CreationJourneySummary
              answers={quizResult.answers}
              discoveries={discoveries}
              onOpenVideo={() => setSection('video')}
              onRepeat={() => {
                setQuizAttempt((attempt) => attempt + 1);
                setSection('quiz');
              }}
            />
          </div>
        )}
        {quizResult && !diaryOpen && section === 'video' && (
          <div data-current="true">
            <CreationVideoStage onContinue={() => setSection('finale')} />
          </div>
        )}
        {quizResult && !diaryOpen && section === 'finale' && (
          <div data-current="true">
            <CreationFinale
              answers={quizResult.answers}
              discoveries={discoveries.length}
            />
          </div>
        )}
        {diaryOpen && (
          <div data-current="true">
            <div className={`${css.actions} ${css.flowNav}`}>
              <button
                type="button"
                onClick={() => {
                  returnToDay.current = true;
                  setDiaryOpen(false);
                }}
              >
                Voltar ao Dia {dayNumber}
              </button>
            </div>
            <div className={book.book}>
              <CreationDiaryChapter discoveries={discoveries} />
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
