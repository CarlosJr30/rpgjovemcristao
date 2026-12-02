// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, expect, test, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { createTraveler, DEFAULT_APPEARANCE } from '../journey/domain/traveler';
import { WorldMapView } from './world-map';
import { WorldView } from './world-screen';
import { StoryView } from './story-screen';
import { StoryVideoPanel, allowedEmbed } from './video-panel';
import { ORIGIN_STORIES, WORLDS } from './catalog';

afterEach(cleanup);
const traveler = () =>
  createTraveler(
    'Lia',
    DEFAULT_APPEARANCE,
    'traveler-a',
    '2026-10-19T12:00:00Z',
  );
test('map offers all nine selectable worlds, official state, and first story link', () => {
  render(<WorldMapView travelerId="traveler-a" records={[]} />);
  const worlds = within(screen.getByRole('list', { name: 'Selecione um mundo' }));
  expect(worlds.getAllByRole('button')).toHaveLength(9);
  expect(screen.getByRole('link', { name: /Acampamento/i })).toHaveAttribute('href', '/journey');
  expect(worlds.getByRole('button', { name: /Selecionar As Origens/ })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('link', { name: /Come.*hist.ria principal/ })).toHaveAttribute('href', '/journey/stories/creation');
  fireEvent.click(worlds.getByRole('button', { name: /Os Patriarcas/ }));
  expect(screen.getByRole('heading', { name: 'Os Patriarcas' })).toBeVisible();
  expect(screen.getByText(/Conte.*atividades deste mundo em prepara/)).toBeVisible();
  expect(screen.getByRole('link', { name: /Ver prepara/ })).toHaveAttribute('href', '/journey/worlds/patriarchs');
});
test('Origins lists five configured stories and separates preparation from completion', () => {
  render(<WorldView world={WORLDS[0]} travelerId="traveler-a" records={[]} />);
  expect(screen.getAllByRole('link', { name: /Ver história/ })).toHaveLength(5);
  expect(screen.getByText(/0% · 0\/5/)).toBeVisible();
});
test('video pending blocks finalization and no player loads', () => {
  const complete = vi.fn();
  const { container } = render(
    <StoryView
      story={ORIGIN_STORIES[0]}
      traveler={traveler()}
      records={[]}
      onComplete={complete}
    />,
  );
  expect(
    screen.getByRole('button', { name: 'Concluir história' }),
  ).toBeDisabled();
  expect(screen.getByText(/Aguardando seleção de um vídeo/)).toBeVisible();
  expect(container.querySelector('iframe,video')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Concluir história' }));
  expect(complete).not.toHaveBeenCalled();
});
test('legacy Garden completion is preserved but grants no official video completion', () => {
  const player = traveler();
  player.progress.gardenCompleted = true;
  player.progress.nextPhaseUnlocked = true;
  render(
    <StoryView story={ORIGIN_STORIES[1]} traveler={player} records={[]} />,
  );
  expect(
    screen.getByRole('link', { name: /Continuar atividades/ }),
  ).toHaveAttribute('href', '/journey/phases/o-jardim-e-a-escolha');
  expect(
    screen.getByRole('button', { name: 'Concluir história' }),
  ).toBeDisabled();
  expect(screen.queryByText(/Visualização registrada/)).toBeNull();
});
test('persistence error does not display confirmed zero progress', () => {
  render(
    <WorldMapView
      travelerId="traveler-a"
      records={[]}
      error="Consulta indisponível"
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Consulta indisponível');
  expect(screen.queryByText(/0 de 5 histórias concluídas/i)).toBeNull();
  expect(screen.queryByRole('link', { name: /começar história principal/i })).toBeNull();
});
test('unavailable and unverifiable videos remain blocked', () => {
  render(
    <StoryVideoPanel
      video={{ ...ORIGIN_STORIES[0].video, availability: 'unavailable' }}
      completed={false}
    />,
  );
  expect(screen.getByText(/O vídeo está indisponível/)).toBeVisible();
});
test('embed source is constructed from allowed provider and validated ID', () => {
  const video = {
    ...ORIGIN_STORIES[0].video,
    provider: 'youtube' as const,
    externalId: 'abcdefghijk',
    availability: 'available' as const,
    source: 'synthetic fixture',
    author: 'fixture',
    verification: 'provider-api' as const,
    embedding: 'allowed' as const, editorialReview: {status:'approved' as const,reference:'test-fixture-only'}, durationSeconds:75, captions:'fixture', accessibleAlternative:'fixture',
    authorization: {
      status: 'approved' as const,
      terms: 'test-only',
      evidence: 'fixture',
    },
  };
  expect(allowedEmbed(video)).toBe(
    'https://www.youtube-nocookie.com/embed/abcdefghijk',
  );
  expect(
    allowedEmbed({ ...video, externalId: 'https://evil.invalid/' }),
  ).toBeNull();
  expect(allowedEmbed({ ...video, externalId: 'javascript:' })).toBeNull();
});
