// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { createHash, webcrypto } from 'node:crypto';
import { TextEncoder } from 'node:util';
import { CREATION_MANIFEST } from './creation-manifest';
import { preparePendingQuiz } from './creation-pending-quiz';
import { CreationAttemptLimitReached } from '../../lib/supabase/repositories/creation-checkpoint-repository';

import { createTraveler, DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import {
  CheckpointExplorer,
  CreationExplorerScreen,
  CreationExplorerView,
} from './creation-explorer';

const creationScreenMocks = vi.hoisted(() => ({
  snapshot: null as unknown,
  rpc: vi.fn(),
}));

vi.mock('../release-ebd/archive', () => ({
  ArchiveAccess: ({ children }: { children: (snapshot: unknown) => React.ReactNode }) =>
    children(creationScreenMocks.snapshot),
}));

vi.mock('../../lib/supabase/client', () => ({
  getSupabaseBrowserClient: () => ({ rpc: creationScreenMocks.rpc }),
}));

vi.mock('./use-story-progress', () => ({
  useStoryProgress: () => ({ records: [] }),
}));

vi.mock('./creation-day-one', () => ({
  default: ({ onObservationEnd, onUnavailable }: { onObservationEnd: (result: 'finished') => void; onUnavailable: () => void }) => (
    <div role="group" aria-label="Exploração 3D do Dia 1" tabIndex={0}>
      <button type="button" data-testid="creation-3d-day-1" onClick={onUnavailable}>
        Simulate Day 1 renderer failure
      </button>
      <button type="button" onClick={() => onObservationEnd('finished')}>Concluir observação do Marco da Luz</button>
    </div>
  ),
}));

vi.mock('./creation-days-3d', () => ({
  default: ({
    dayNumber,
    onUnavailable,
    onObserveMarker,
    onCompleteMarker,
    markers,
  }: {
    dayNumber: number;
    onUnavailable: () => void;
    onObserveMarker: (id: string) => void;
    onCompleteMarker: (id: string) => void;
    markers: { id: string; label: string }[];
  }) => (
    <div data-testid={`creation-3d-day-${dayNumber}`}>
      <button type="button" onClick={() => onObserveMarker(`creation-day-${dayNumber}-marker-1`)}>
        Emitir observação local Dia {dayNumber}
      </button>
      <button type="button" onClick={() => onCompleteMarker(`creation-day-${dayNumber}-marker-1`)}>
        Concluir marco Dia {dayNumber}
      </button>
      {markers.map(({ id, label }) => (
        <button key={id} type="button" onClick={() => onCompleteMarker(id)}>
          Concluir marco: {label}
        </button>
      ))}
      <button type="button" onClick={onUnavailable}>
        Simulate Day {dayNumber} renderer failure
      </button>
    </div>
  ),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const traveler = createTraveler(
  'Viajante Teste',
  DEFAULT_APPEARANCE,
  'traveler-test',
  '2026-01-01',
);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  creationScreenMocks.snapshot = null;
});

test('opens day one directly in the local demonstration without claiming official progress', () => {
  const storageWrite = vi.spyOn(Storage.prototype, 'setItem');
  render(<CreationExplorerView traveler={traveler} />);
  expect(screen.getByRole('heading', { level: 1, name: /^Dia 1/ })).toBeInTheDocument();
  expect(screen.getByText(/sempre come\u00e7a no Dia 1/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
  const alternative = screen.getByRole('list', { name: 'Navegação acessível' });
  fireEvent.click(
    within(alternative).getByRole('button', { name: 'Marco da luz' }),
  );
  expect(screen.getByTestId('traveler-position')).toHaveStyle({ left: '22%' });
  fireEvent.click(screen.getByRole('button', { name: 'Abrir desafio bíblico' }));
  fireEvent.click(screen.getByRole('radio', { name: 'O painel de recompensas.' }));
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  expect(screen.getAllByText(/tente novamente/i).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('radio', { name: 'O portal do Santuário.' }));
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  expect(screen.getByRole('heading', { name: 'Resposta correta' })).toBeInTheDocument();
  expect(screen.getByText('O portal do Santuário.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Voltar à Jornada/ })).toHaveAttribute('href', '/journey');
  expect(screen.queryByText('Santuário da Jornada')).not.toBeInTheDocument();
  expect(storageWrite).not.toHaveBeenCalled();
});

test('moves with desktop keyboard controls and exposes the real traveler avatar', () => {
  render(<CreationExplorerView traveler={traveler} />);
  const avatar = screen.getByTestId('traveler-position');
  const map = screen.getByRole('group', { name: 'Exploração do Dia 1' });
  fireEvent.keyDown(map, { key: 'ArrowRight' });
  expect(avatar).toHaveStyle({ left: '27%' });
  fireEvent.keyDown(map, { key: 'ArrowUp' });
  expect(avatar).toHaveStyle({ top: '47%' });
});

test('HUD exposes day progress and panels close with Escape', () => {
  render(<CreationExplorerView traveler={traveler} />);
  const hud = screen.getByRole('navigation', { name: /Controles/ });
  expect(hud).toHaveTextContent(/Dia 1.*Luz e trevas/);
  expect(hud).toHaveTextContent('0/1 marcos');

  const objectives = screen.getByRole('button', { name: 'Objetivos' });
  fireEvent.click(objectives);
  expect(objectives).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('list', { name: 'Navegação acessível' })).toBeVisible();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Objetivos' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('list', { name: 'Navegação acessível' })).not.toBeInTheDocument();
});

test('requires each day’s educational interaction and correct answer before advancing through all seven days', () => {
  const storageWrite = vi.spyOn(Storage.prototype, 'setItem');
  const view = render(
    <CreationExplorerView traveler={traveler} />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
  const list = within(
    screen.getByRole('list', { name: 'Navegação acessível' }),
  );
  const choose = (name: string) =>
    fireEvent.click(list.getByRole('button', { name }));
  const submit = () =>
    fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));

  expect(
    screen.queryByRole('button', { name: 'Abrir Harmonia da Criação' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Abrir Harmonia da Criação' }),
  ).not.toBeInTheDocument();
  const itinerary = [
    { markers: ['Marco da luz'], correct: 'O portal do Santuário.' },
    {
      markers: ['Marco do céu'],
      correct: 'Visitando os marcos da cena.',
    },
    {
      markers: ['Terra', 'Mares', 'Vegetação'],
      correct: /A descoberta continua registrada uma vez/,
    },
    { markers: ['Marco dos luminares'], correct: /Na navegação acessível/ },
    { markers: ['Marco da vida'], correct: 'Usando a saída da cena.' },
    { markers: ['Marco da humanidade'], correct: /A demonstração reinicia/ },
    {
      markers: ['Marco do descanso'],
      correct: /Concluir as atividades dos sete dias/,
    },
  ];
  itinerary.forEach(({ markers, correct }, index) => {
    expect(
      screen.getByRole('heading', { level: 1, name: new RegExp(`^Dia ${index + 1} —`) }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Ler Gênesis.*NVI/ }),
    ).toBeInTheDocument();
    for (const [markerIndex, marker] of markers.entries()) {
      expect(
        screen.queryByRole('form', { name: 'Desafio demonstrativo' }),
      ).not.toBeInTheDocument();
      choose(marker);
      if (index === 2) {
        const remaining = markers.length - markerIndex - 1;
        if (remaining)
          expect(
            within(screen.getByRole('complementary')).getByText(new RegExp(`Faltam ${remaining} de 3 marcos\\.`)),
          ).toBeInTheDocument();
        else
          expect(
            within(screen.getByRole('complementary')).getByText(/Desafio do Dia 3 disponível/),
          ).toBeInTheDocument();
        if (markerIndex === 0) {
          fireEvent.click(
            list.getByRole('button', { name: `${marker} · Visitado` }),
          );
          expect(
            within(screen.getByRole('complementary')).getByText(/Faltam 2 de 3 marcos\./),
          ).toBeInTheDocument();
          expect(list.getByRole('button', { name: 'Terra · Visitado' })).toBeInTheDocument();
        }
      }
    }
    fireEvent.click(screen.getByRole('button', { name: 'Abrir desafio bíblico' }));
    if (index === 2)
      expect(
        within(
          screen.getByRole('list', { name: 'Notas dos marcos visitados' }),
        ).getAllByRole('listitem'),
      ).toHaveLength(3);
    const answer = screen.getByRole('radio', { name: correct });
    const wrong = screen
      .getAllByRole('radio')
      .find((radio) => radio !== answer)!;
    const advance =
      index < 6
        ? `Próximo Dia ${index + 2}`
        : 'Abrir Harmonia da Criação';
    fireEvent.click(wrong);
    submit();
    expect(screen.getByText(/tente novamente/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: advance }),
    ).not.toBeInTheDocument();
    fireEvent.click(answer);
    submit();
    expect(
      screen.getByText(/Resposta correta/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: advance }));
  });
  expect(
    screen.getByRole('heading', { name: 'Harmonia da Criação' }),
  ).toHaveFocus();
  expect(
    within(
      screen.getByRole('list', { name: 'Símbolos embaralhados' }),
    ).getAllByRole('button'),
  ).toHaveLength(7);
  const click = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }));
  const bank = within(
    screen.getByRole('list', { name: 'Símbolos embaralhados' }),
  );
  const symbols = [
    'Luz e trevas',
    'Firmamento',
    'Terra, mares e vegetação',
    'Luminares',
    'Aves e criaturas das águas',
    'Animais terrestres e humanidade',
    'Descanso do sétimo dia',
  ];
  expect(
    screen.queryByRole('button', { name: 'Abrir Quiz da Criação' }),
  ).not.toBeInTheDocument();
  fireEvent.click(bank.getByRole('button', { name: symbols[0] }));
  click('Abrir Diário Bíblico');
  const chapter = within(
    screen.getByRole('region', { name: 'Diário Bíblico da Criação' }),
  );
  expect(chapter.getAllByText('Descoberto nesta demonstração')).toHaveLength(7);
  expect(chapter.getAllByRole('link', { name: /Ler Gênesis/ })).toHaveLength(7);
  click('Voltar ao Dia 7');
  expect(
    bank.getByRole('button', { name: /Luz e trevas, posicionado/ }),
  ).toHaveAttribute('aria-disabled', 'true');
  symbols
    .slice(1)
    .forEach((name) => fireEvent.click(bank.getByRole('button', { name })));
  click('Verificar sequência');
  click('Abrir Quiz da Criação');

  const expectedAnswers = [
    'No Santuário.',
    'O estado Visitado.',
    'Para consultar referências e resumos.',
    'Os sete símbolos dos dias.',
    'Nenhum progresso oficial.',
  ];
  function respond(answer: string | RegExp, index: number) {
    expect(
      screen.getByRole('heading', {
        name: new RegExp(`Pergunta ${index + 1} de 5`),
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(
      screen.getByRole('button', { name: 'Confirmar resposta' }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: answer }));
    click('Confirmar resposta');
  }
  respond('No vídeo.', 0);
  click('Abrir Diário Bíblico');
  click('Voltar ao Dia 7');
  expectedAnswers.slice(1).forEach((answer, i) => respond(answer, i + 1));
  expect(screen.getByRole('status')).toHaveTextContent(
    'Você concluiu o Quiz da Criação! 4 de 5 acertos.',
  );
  expect(screen.getByText(/7 de 7 dias/)).toBeInTheDocument();
  expect(screen.getByText(/vídeo obrigatório ainda falta/)).toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: /Gênesis.*NVI/ })).toHaveLength(7);
  expect(
    within(
      screen.getByRole('list', { name: 'Resumo dos sete dias da Criação' }),
    ).getAllByRole('listitem'),
  ).toHaveLength(7);
  click('Abrir Diário Bíblico');
  click('Voltar ao Dia 7');
  expect(screen.getByRole('status')).toHaveTextContent('4 de 5 acertos');
  click('Repetir quiz');
  expectedAnswers.forEach(respond);
  expect(screen.getByRole('status')).toHaveTextContent('5 de 5 acertos');
  expect(
    screen.getByText(/Recompensa futura prevista.*60 XP.*Baú Raro/),
  ).toBeInTheDocument();
  click('Abrir etapa do vídeo obrigatório');
  expect(
    screen.getByRole('heading', { name: 'Vídeo educativo' }),
  ).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent('Vídeo pendente');
  expect(view.container.querySelector('video, iframe')).toBeNull();
  click('Abrir Diário Bíblico');
  click('Voltar ao Dia 7');
  expect(screen.getByRole('status')).toHaveTextContent('Vídeo pendente');
  click('Ver estado da conclusão');
  expect(
    screen.getByRole('heading', { name: 'Encerramento da Criação' }),
  ).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent(
    'Conclusão oficial bloqueada',
  );
  expect(screen.getByText('Quiz: 5 de 5 acertos.')).toBeInTheDocument();
  expect(
    within(
      screen.getByRole('table', { name: 'Planejamento de recompensas' }),
    ).getByText('500 XP + 200 moedas + 4 baús'),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/Recebidas nesta demonstração/).closest('p'),
  ).toHaveTextContent('nenhuma');
  expect(
    screen.getByRole('link', { name: 'Voltar ao mapa de mundos' }),
  ).toHaveAttribute('href', '/journey/worlds');
  expect(
    screen.queryByRole('link', { name: /Jardim do Éden/i }),
  ).not.toBeInTheDocument();
  click('Abrir Diário Bíblico');
  click('Voltar ao Dia 7');
  expect(screen.getByRole('status')).toHaveTextContent(
    'Conclusão oficial bloqueada',
  );
  expect(storageWrite).not.toHaveBeenCalled();
  view.unmount();
  render(<CreationExplorerView traveler={traveler} />);
  expect(screen.getByRole('heading', { level: 1, name: /^Dia 1/ })).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Abrir Harmonia da Criação' }),
  ).not.toBeInTheDocument();
}, 15_000);

const accessibleMap = () =>
  within((() => {
    const list = screen.queryByRole('list', { name: /Navega.*acess.vel/ });
    if (list) return list;
    fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
    return screen.getByRole('list', { name: /Navega.*acess.vel/ });
  })());

const manifest = createHash('sha256').update(CREATION_MANIFEST).digest('hex');

beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('crypto', webcrypto);
  vi.stubGlobal('TextEncoder', TextEncoder);
});
afterEach(() => vi.unstubAllGlobals());

const remoteSnapshot = {
  manifestText: CREATION_MANIFEST,
  manifestHash: manifest,
  version: 1 as const,
  storyId: 'creation' as const,
  revision: 1,
  available: true,
  completedDays: [1, 2, 3],
  consumedDays: [] as number[],
  harmonyCompleted: false,
  quizAttempts: 0,
  bestQuizScore: null,
  videoCompleted: false,
};
const archive = { traveler, inventory: [], persistedProgress: false };

test('keeps the production demo local and never calls checkpoint RPCs when the flag is off', () => {
  vi.stubEnv('NEXT_PUBLIC_CREATION_CHECKPOINTS', 'false');
  vi.stubEnv(
    'NEXT_PUBLIC_SUPABASE_URL',
    'https://wkdvdzfkbwvhyjmamrsg.supabase.co',
  );
  creationScreenMocks.snapshot = archive;
  render(<CreationExplorerScreen />);
  expect(screen.getByRole('heading', { level: 1, name: /^Dia 1/ })).toBeInTheDocument();
  expect(creationScreenMocks.rpc).not.toHaveBeenCalled();
});

test.each([
  { failedDay: 1, marker: 'Marco da luz' },
  { failedDay: 2, marker: 'Marco do céu' },
])('falls back on Day $failedDay and mounts the next day in 3D', async ({ failedDay, marker }) => {
  vi.stubGlobal('WebGL2RenderingContext', class WebGL2RenderingContext {});
  const repo = makeRepository();
  const before = { ...remoteSnapshot, completedDays: failedDay === 1 ? [] : [1] };
  const after = { ...before, completedDays: [...before.completedDays, failedDay] };
  repo.read
    .mockResolvedValueOnce(before)
    .mockResolvedValueOnce(after);
  repo.submitDay.mockResolvedValue({ completed: true });

  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial: before, repository: repo }}
    />,
  );

  expect(await screen.findByTestId(`creation-3d-day-${failedDay}`)).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: `Simulate Day ${failedDay} renderer failure` }),
  );
  expect(
    screen.getByRole('group', { name: `Exploração do Dia ${failedDay}` }),
  ).toBeInTheDocument();
  fireEvent.click(
    accessibleMap().getByRole('button', { name: marker }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Abrir desafio bíblico' }));
  fireEvent.click(screen.getAllByRole('radio')[0]!);
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar resposta' }));
  fireEvent.click(
    await within(screen.getByRole('dialog')).findByRole('button', { name: 'Próximo Dia' }),
  );

  expect(await screen.findByTestId(`creation-3d-day-${failedDay + 1}`)).toBeInTheDocument();
});

const makeRepository = () => ({
  read: vi.fn(),
  submitDay: vi.fn(),
  submitHarmony: vi.fn(),
  submitQuiz: vi.fn(),
});

test('Day 1 offers the authorized challenge after the Marco da Luz without approving the day', async () => {
  vi.stubGlobal('WebGL2RenderingContext', class WebGL2RenderingContext {});
  const repository = makeRepository();
  const initial = { ...remoteSnapshot, completedDays: [] };
  repository.read.mockResolvedValue(initial);
  render(<CreationExplorerView traveler={traveler} remote={{ accountId: 'owner', initial, repository }} />);

  const hud = screen.getByRole('navigation', { name: 'Controles da exploração' });
  const openChallenge = 'Abrir desafio bíblico';
  expect(screen.queryByRole('button', { name: openChallenge })).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'Concluir observação do Marco da Luz' }));
  expect(hud).toHaveTextContent('1/1 marcos');
  expect(within(hud).getByRole('button', { name: openChallenge })).toBeVisible();

  fireEvent.click(within(hud).getByRole('button', { name: 'Objetivos' }));
  const heading = screen.getByRole('heading', { name: 'Objetivo do dia' });
  expect(heading).toHaveFocus();
  expect(hud).toHaveAttribute('data-objectives-open', 'true');
  const objectives = within(heading.closest('aside')!);
  expect(within(hud).queryByRole('button', { name: openChallenge })).not.toBeInTheDocument();
  expect(objectives.getByRole('button', { name: openChallenge })).toBeVisible();
  fireEvent.click(within(hud).getByRole('button', { name: 'Fechar objetivos' }));
  const scene = screen.getByRole('group', { name: 'Exploração 3D do Dia 1' });
  expect(scene).toHaveFocus();
  fireEvent.click(within(hud).getByRole('button', { name: openChallenge }));

  const dialog = screen.getByRole('dialog', { name: 'Luz e trevas' });
  expect(dialog).toHaveFocus();
  expect(within(dialog).getAllByRole('radio').length).toBeGreaterThan(0);
  expect(within(dialog).queryByRole('button', { name: /Próximo dia/i })).not.toBeInTheDocument();
  expect(repository.submitDay).not.toHaveBeenCalled();
  expect(screen.getByText(/Dias confirmados pelo servidor: 0 de 7/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar desafio' }));
  expect(within(hud).getByRole('button', { name: openChallenge })).toHaveFocus();
});

test.each([
  { day: 2, title: 'Firmamento', reference: 'Gênesis 1:6–8', markers: ['Marco do céu'] },
  { day: 3, title: 'Terra e vegetação', reference: 'Gênesis 1:9–13', markers: ['Terra', 'Mares', 'Vegetação'] },
  { day: 4, title: 'Luminares', reference: 'Gênesis 1:14–19', markers: ['Marco dos luminares'] },
  { day: 5, title: 'Aves e criaturas das águas', reference: 'Gênesis 1:20–23', markers: ['Marco da vida'] },
  { day: 6, title: 'Animais terrestres e humanidade', reference: 'Gênesis 1:24–31', markers: ['Marco da humanidade'] },
  { day: 7, title: 'Descanso e reflexão', reference: 'Gênesis 2:1–3', markers: ['Marco do descanso'] },
])('offers Day $day challenge from HUD and Objectives with the shared premium dialog', async ({ day, title, reference, markers }) => {
  vi.stubGlobal('WebGL2RenderingContext', class WebGL2RenderingContext {});
  const repository = makeRepository();
  const initial = {
    ...remoteSnapshot,
    completedDays: Array.from({ length: day - 1 }, (_, index) => index + 1),
    consumedDays: [],
  };
  repository.read.mockResolvedValue(initial);
  const hud = render(
    <CreationExplorerView traveler={traveler} remote={{ accountId: 'owner', initial, repository }} />,
  );
  const openLabel = 'Abrir desafio bíblico';
  expect(await screen.findByTestId(`creation-3d-day-${day}`)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: openLabel })).not.toBeInTheDocument();

  for (const marker of markers) {
    fireEvent.click(screen.getByRole('button', { name: `Concluir marco: ${marker}` }));
  }
  const objectivesButton = screen.getByRole('button', { name: 'Objetivos' });
  fireEvent.click(objectivesButton);
  const objectives = screen.getByRole('complementary');
  const objectiveAction = within(objectives).getByRole('button', { name: openLabel });
  expect(objectiveAction).toBeVisible();
  fireEvent.click(objectiveAction);

  const dialog = screen.getByRole('dialog', { name: title });
  expect(dialog).toHaveFocus();
  expect(within(dialog).getByText(`Desafio do Dia ${day} · ${title}`)).toBeInTheDocument();
  expect(within(dialog).getByText(reference, { exact: true })).toBeInTheDocument();
  expect(within(dialog).getByRole('form', { name: 'Desafio da Criação' }).className).toMatch(/dayOneChallenge/);
  expect(repository.submitDay).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar desafio' }));
  expect(objectiveAction).toHaveFocus();

  fireEvent.click(screen.getByRole('button', { name: 'Fechar objetivos' }));
  const hudAction = within(hud.container.querySelector('nav')!).getByRole('button', { name: openLabel });
  expect(hudAction).toBeVisible();
  fireEvent.click(hudAction);
  expect(screen.getByRole('dialog', { name: title })).toHaveFocus();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(hudAction).toHaveFocus();
});

test('keeps local observations separate from marker completion and challenge access', async () => {
  vi.stubGlobal('WebGL2RenderingContext', class WebGL2RenderingContext {});
  const initial = { ...remoteSnapshot, completedDays: [1] };
  const repo = makeRepository();

  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial, repository: repo }}
    />,
  );

  expect(await screen.findByTestId('creation-3d-day-2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
  expect(screen.queryByRole('button', { name: 'Abrir desafio bíblico' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Emitir observação local Dia 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Emitir observação local Dia 2' }));
  expect(await screen.findByRole('status', { name: 'Observações locais desta sessão' })).toHaveTextContent(
    'Observações locais nesta sessão: 1 de 1. Elas não concluem marcos nem liberam a avaliação.',
  );
  expect(screen.queryByRole('button', { name: 'Abrir desafio bíblico' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Concluir marco Dia 2' }));
  expect(await screen.findByRole('button', { name: 'Abrir desafio bíblico' })).toBeInTheDocument();
});

test('records a DOM fallback observation without completing its marker', () => {
  render(<CreationExplorerView traveler={traveler} />);
  fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
  expect(screen.queryByRole('button', { name: 'Abrir desafio bíblico' })).not.toBeInTheDocument();

  const map = screen.getByRole('group', { name: 'Exploração do Dia 1' });
  for (const [key, count] of [['ArrowDown', 6], ['ArrowRight', 10], ['ArrowUp', 6]] as const) {
    for (let step = 0; step < count; step += 1) {
      fireEvent.keyDown(map, { key });
      fireEvent.keyUp(map, { key });
    }
  }

  expect(screen.getByRole('status', { name: 'Observações locais desta sessão' })).toHaveTextContent(
    'Observações locais nesta sessão: 1 de 1.',
  );
  expect(screen.queryByRole('button', { name: 'Abrir desafio bíblico' })).not.toBeInTheDocument();
});

test('resumes at the first pending day and ignores an old traveler response', async () => {
  const repo = makeRepository();
  let resolveOld!: (result: typeof remoteSnapshot) => void;
  repo.read.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveOld = resolve;
      }),
  );
  repo.read.mockResolvedValueOnce(remoteSnapshot);
  const view = render(
    <CheckpointExplorer
      accountId="owner"
      snapshot={archive}
      repository={repo}
    />,
  );
  const other = { ...archive, traveler: { ...traveler, id: 'other-traveler' } };
  view.rerender(
    <CheckpointExplorer accountId="owner" snapshot={other} repository={repo} />,
  );
  await screen.findByText(/Dias confirmados pelo servidor: 3/);
  await act(async () => resolveOld({ ...remoteSnapshot, completedDays: [] }));
  expect(screen.getByRole('heading', { level: 1, name: /^Dia 4/ })).toBeInTheDocument();
  expect(repo.read).toHaveBeenLastCalledWith('other-traveler');
});

test.each([
  ['network unavailable', /não recebeu resposta HTTP/],
  ['invalid session', /sessão desta conta/],
] as const)(
  'offers retry for %s without showing an unconfirmed state',
  async (error, diagnostic) => {
    const repo = makeRepository();
    repo.read
      .mockRejectedValueOnce(new Error(error))
      .mockResolvedValueOnce(remoteSnapshot);
    render(
      <CheckpointExplorer
        accountId="owner"
        snapshot={archive}
        repository={repo}
      />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      diagnostic,
    );
    expect(screen.queryByText(/Dias confirmados/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(
      await screen.findByText(/Dias confirmados pelo servidor: 3/),
    ).toBeInTheDocument();
  },
);

test('preserves the last confirmed checkpoint after a failed refresh and gates evaluation until retry succeeds', async () => {
  const repo = makeRepository();
  const first = { ...remoteSnapshot, completedDays: [] };
  repo.read
    .mockRejectedValueOnce(new Error('network unavailable'))
    .mockResolvedValueOnce(first);
  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial: first, repository: repo }}
    />,
  );
  await screen.findByText(/Dias confirmados pelo servidor: 0 de 7/);
  fireEvent.click(
    accessibleMap().getByRole('button', { name: 'Marco da luz' }),
  );
  expect(screen.getByRole('button', { name: 'Abrir desafio bíblico' })).toBeInTheDocument();

  fireEvent.focus(window);
  expect(await screen.findByText(/não recebeu resposta HTTP/i)).toBeInTheDocument();
  expect(screen.getByText(/Última confirmação do servidor: 0 de 7/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Consultar avaliação' })).toBeInTheDocument();
  expect(repo.submitDay).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Consultar avaliação' }));
  expect(await screen.findByRole('dialog', { name: /Luz e trevas/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Conferir resposta' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Consultar estado oficial' }));
  expect(await screen.findByRole('button', { name: 'Conferir resposta' })).toBeInTheDocument();
  expect(repo.submitDay).not.toHaveBeenCalled();
});

test('keeps the demo playable with the server publication gate closed', async () => {
  const repo = makeRepository();
  repo.read.mockResolvedValue({ ...remoteSnapshot, available: false });
  render(
    <CheckpointExplorer
      accountId="owner"
      snapshot={archive}
      repository={repo}
    />,
  );
  expect(await screen.findByRole('heading', { level: 1, name: /^Dia 1/ })).toBeInTheDocument();
  expect(repo.submitDay).not.toHaveBeenCalled();
});

test('resends the same daily answer after a lost response and waits for a confirmed snapshot', async () => {
  const repo = makeRepository();
  const first = { ...remoteSnapshot, completedDays: [] };
  repo.submitDay
    .mockRejectedValueOnce(new Error('connection lost'))
    .mockImplementationOnce(async () => {
      repo.read.mockResolvedValue({
        ...first,
        completedDays: [1],
        consumedDays: [1],
      });
      return { completed: true };
    });
  repo.read.mockResolvedValue(first);
  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial: first, repository: repo }}
    />,
  );
  fireEvent.click(
    accessibleMap().getByRole('button', { name: 'Marco da luz' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Abrir desafio bíblico' }));
  fireEvent.click(screen.getByRole('radio', { name: 'O portal do Santuário.' }));
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar resposta' }));
  expect(await screen.findByText(/o servidor confirmou que esta tentativa não foi registrada/i)).toBeInTheDocument();
  expect(screen.getByLabelText('O portal do Santuário.')).toBeEnabled();
  expect(
    screen.queryByRole('button', { name: /Prosseguir/ }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar resposta' }));
  expect(
    await screen.findByRole('button', { name: /Próximo Dia/ }),
  ).toBeInTheDocument();
  expect(repo.submitDay).toHaveBeenCalledTimes(2);
  expect(repo.submitDay.mock.calls[1]).toEqual([traveler.id, 1, 1, 1]);
  expect(repo.submitDay.mock.calls[1]).toEqual(repo.submitDay.mock.calls[0]);
});

test('shows incorrect server results and locks the official evaluation without advancing', async () => {
  const repo = makeRepository();
  const first = { ...remoteSnapshot, completedDays: [] };
  repo.read.mockResolvedValue(first);
  repo.submitDay.mockResolvedValue({ completed: false });
  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial: first, repository: repo }}
    />,
  );
  await screen.findByText(/Dias confirmados pelo servidor: 0 de 7/);
  fireEvent.click(accessibleMap().getByRole('button', { name: 'Marco da luz' }));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir desafio bíblico' }));
  fireEvent.click(screen.getAllByRole('radio')[0]!);
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar resposta' }));

  expect(await screen.findByText(/resposta foi incorreta/i)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Conferir resposta' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Prosseguir para o Dia 2/ })).not.toBeInTheDocument();
});

test('reconciles a duplicate attempt against the server checkpoint before showing a lock', async () => {
  const repo = makeRepository();
  const first = { ...remoteSnapshot, completedDays: [] };
  repo.read.mockResolvedValueOnce(first).mockResolvedValueOnce({ ...first, completedDays: [1] });
  repo.submitDay.mockRejectedValue(new CreationAttemptLimitReached());
  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial: first, repository: repo }}
    />,
  );
  await screen.findByText(/Dias confirmados pelo servidor: 0 de 7/);
  fireEvent.click(accessibleMap().getByRole('button', { name: 'Marco da luz' }));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir desafio bíblico' }));
  fireEvent.click(screen.getAllByRole('radio')[0]!);
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar resposta' }));

  expect(await screen.findByRole('button', { name: /Prosseguir para o Dia 2/ })).toBeInTheDocument();
  expect(screen.getByText('Dia concluído e confirmado pelo servidor.')).toBeInTheDocument();
});

test('renders a server-side attempt lock clearly and keeps only review available', async () => {
  const repo = makeRepository();
  const first = { ...remoteSnapshot, completedDays: [] };
  repo.read.mockResolvedValue(first);
  repo.submitDay.mockRejectedValue(new CreationAttemptLimitReached());
  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial: first, repository: repo }}
    />,
  );
  await screen.findByText(/Dias confirmados pelo servidor: 0 de 7/);
  fireEvent.click(accessibleMap().getByRole('button', { name: 'Marco da luz' }));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir desafio bíblico' }));
  fireEvent.click(screen.getAllByRole('radio')[1]!);
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar resposta' }));

  expect(await screen.findByText(/uma nova avaliação dependerá/i)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Conferir resposta' })).not.toBeInTheDocument();
  expect(
    within(screen.getByRole('dialog')).getByRole('link', { name: /Ler Gênesis/ }),
  ).toBeInTheDocument();
});

test('restores completed-day progression from the checkpoint after reload', async () => {
  const repo = makeRepository();
  repo.read.mockResolvedValue({ ...remoteSnapshot, completedDays: [1] });
  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial: { ...remoteSnapshot, completedDays: [1] }, repository: repo }}
    />,
  );

  expect(await screen.findByRole('heading', { level: 1, name: /^Dia 2/ })).toBeInTheDocument();
  expect(screen.getByText(/Dias confirmados pelo servidor: 1 de 7/)).toBeInTheDocument();
});

test('restores the consumed attempt in a new session and after changing traveler', async () => {
  const repo = makeRepository();
  repo.read.mockResolvedValue({ ...remoteSnapshot, completedDays: [], consumedDays: [1] });
  const open = (snapshot = archive) => render(
    <CheckpointExplorer accountId="owner" snapshot={snapshot} repository={repo} />,
  );
  async function expectLocked() {
    expect(await screen.findByText(/já utilizou sua tentativa oficial/)).toBeInTheDocument();
    fireEvent.click(accessibleMap().getByRole('button', { name: 'Marco da luz' }));
    expect(screen.queryByRole('button', { name: 'Conferir resposta' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Prosseguir para o Dia 2/ })).not.toBeInTheDocument();
  }
  const firstSession = open();
  await expectLocked();
  firstSession.unmount();
  sessionStorage.clear();
  const newSession = open();
  await expectLocked();
  newSession.unmount();
  open({ ...archive, traveler: { ...traveler, id: 'another-traveler' } });
  await expectLocked();
  expect(repo.read).toHaveBeenLastCalledWith('another-traveler');
  expect(repo.submitDay).not.toHaveBeenCalled();
});

test('keeps exploration open without enabling evaluation on an old backend or a read failure', async () => {
  const repo = makeRepository();
  const legacy = { ...remoteSnapshot, completedDays: [], consumedDays: undefined };
  repo.read.mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(legacy)
    .mockResolvedValue({ ...legacy, consumedDays: [] });
  render(<CheckpointExplorer accountId="owner" snapshot={archive} repository={repo} />);
  expect(await screen.findByRole('alert')).toHaveTextContent(/conexão/);
  expect(screen.getByRole('group', { name: /Exploração do Dia 1/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Objetivos' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/servidor ainda não informa/);
  fireEvent.click(accessibleMap().getByRole('button', { name: 'Marco da luz' }));
  expect(screen.queryByRole('button', { name: 'Abrir desafio bíblico' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir desafio bíblico' }));
  expect(await screen.findByRole('button', { name: 'Conferir resposta' })).toBeInTheDocument();
  expect(repo.submitDay).not.toHaveBeenCalled();
});

test('retries a failed quiz submission with the same operation ID and keeps partial scores private', async () => {
  const repo = makeRepository();
  const initial = {
    ...remoteSnapshot,
    completedDays: [1, 2, 3, 4, 5, 6, 7],
    harmonyCompleted: true,
  };
  repo.submitQuiz
    .mockImplementationOnce(async () => {
      repo.read.mockResolvedValue({
        ...initial,
        quizAttempts: 1,
        bestQuizScore: null,
      });
      throw new Error('connection lost');
    })
    .mockImplementationOnce(
      async (_traveler, revision, attemptId) => ({
        score: null,
        revision,
        attemptId,
      }),
    );
  repo.read.mockResolvedValue(initial);
  render(
    <CreationExplorerView
      traveler={traveler}
      remote={{ accountId: 'owner', initial, repository: repo }}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
  fireEvent.click(screen.getByRole('button', { name: /Abrir Harmonia/ }));
  fireEvent.click(await screen.findByRole('button', { name: /Abrir Quiz/ }));
  for (let index = 0; index < 5; index++) {
    const question = await screen.findByRole('group', {
      name: new RegExp('Pergunta ' + (index + 1) + ' de 5'),
    });
    fireEvent.click(within(question).getAllByRole('radio')[0]);
    fireEvent.click(
      within(question).getByRole('button', { name: 'Confirmar resposta' }),
    );
  }
  expect(await screen.findByRole('alert')).toHaveTextContent(
    /confirmar a tentativa/,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Reenviar tentativa' }));
  expect(await screen.findByText(/pontuação parcial fica reservada/)).toBeInTheDocument();
  expect(repo.submitQuiz).toHaveBeenCalledTimes(2);
  expect(repo.submitQuiz.mock.calls[1]).toEqual(repo.submitQuiz.mock.calls[0]);
  expect(
    screen.queryByRole('button', { name: /v.deo obrigat.rio/ }),
  ).not.toBeInTheDocument();
});

test('blocks a modified published manifest with an arbitrary server hash', async () => {
  const repo = makeRepository();
  repo.read.mockResolvedValue({
    ...remoteSnapshot,
    manifestHash: '0'.repeat(64),
  });
  render(
    <CheckpointExplorer
      accountId="owner"
      snapshot={archive}
      repository={repo}
    />,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(/n.o p.de ser validado/);
  expect(repo.submitDay).not.toHaveBeenCalled();
});

test('renders the public server projection with no grading keys in the client manifest', async () => {
  const repo = makeRepository();
  const official = JSON.parse(CREATION_MANIFEST);
  expect(CREATION_MANIFEST).not.toMatch(/"(?:answer|correctOptionId|explanation)":/);
  official.days[3].title = 'Título publicado pelo servidor';
  const manifestText = JSON.stringify(official);
  const manifestHash = createHash('sha256').update(manifestText).digest('hex');
  repo.read.mockResolvedValue({ ...remoteSnapshot, manifestText, manifestHash });
  render(
    <CheckpointExplorer
      accountId="owner"
      snapshot={archive}
      repository={repo}
    />,
  );
  expect(
    await screen.findByRole('heading', { level: 1, name: /^Dia 4.*Título publicado pelo servidor/ }),
  ).toBeInTheDocument();
});

test('resumes the same committed quiz after reloading and losing the HTTP response', async () => {
  const repo = makeRepository();
  const initial = {
    ...remoteSnapshot,
    completedDays: [1, 2, 3, 4, 5, 6, 7],
    harmonyCompleted: true,
    quizAttempts: 1,
    bestQuizScore: null,
  };
  const pending = preparePendingQuiz(
    JSON.stringify(['owner', traveler.id, 1, manifest]),
    [1, 2, 3, 1, 2],
  );
  repo.read.mockResolvedValue(initial);
  repo.submitQuiz.mockResolvedValue({
    attemptId: pending.id,
    revision: 1,
    score: null,
    replayed: true,
  });
  render(
    <CheckpointExplorer
      accountId="owner"
      snapshot={archive}
      repository={repo}
    />,
  );
  fireEvent.click(
    await screen.findByRole('button', { name: /Retomar tentativa pendente/ }),
  );
  expect(await screen.findByText(/pontuação parcial fica reservada/)).toBeInTheDocument();
  expect(repo.submitQuiz).toHaveBeenCalledWith(
    traveler.id,
    1,
    pending.id,
    pending.answers,
  );
  expect(
    screen.queryByRole('button', { name: /Retomar tentativa pendente/ }),
  ).not.toBeInTheDocument();
});

test('invalidates pending attempts on traveler change and clears a revoked open screen', async () => {
  const repo = makeRepository();
  const initial = {
    ...remoteSnapshot,
    completedDays: [1, 2, 3, 4, 5, 6, 7],
    harmonyCompleted: true,
  };
  preparePendingQuiz(
    JSON.stringify(['owner', traveler.id, 1, manifest]),
    [1, 2, 3, 1, 2],
  );
  repo.read.mockResolvedValue(initial);
  const view = render(
    <CheckpointExplorer
      accountId="owner"
      snapshot={archive}
      repository={repo}
    />,
  );
  await screen.findByRole('button', { name: /Retomar tentativa pendente/ });
  const other = { ...archive, traveler: { ...traveler, id: 'other-traveler' } };
  view.rerender(
    <CheckpointExplorer accountId="owner" snapshot={other} repository={repo} />,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Objetivos' }));
  fireEvent.click(
    await screen.findByRole('button', { name: /Abrir Harmonia/ }),
  );
  await screen.findByRole('button', { name: /Abrir Quiz/ });
  expect(
    screen.queryByRole('button', { name: /Retomar tentativa pendente/ }),
  ).not.toBeInTheDocument();
  repo.read.mockResolvedValue({ ...initial, available: false });
  fireEvent.focus(window);
  expect(await screen.findByRole('alert')).toHaveTextContent(/indispon.vel/);
  expect(
    screen.queryByRole('button', { name: /Abrir Quiz/ }),
  ).not.toBeInTheDocument();
  expect(repo.submitQuiz).not.toHaveBeenCalled();
});
