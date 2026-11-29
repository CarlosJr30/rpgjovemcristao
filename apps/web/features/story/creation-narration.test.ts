import { afterEach, expect, test, vi } from 'vitest';
import { AudioManager, gameAudio } from '../journey/audio/audio-manager';
import { CreationNarrationController, DAY_ONE_LIGHT_NARRATION } from './creation-narration';

afterEach(() => vi.restoreAllMocks());

test('a late voice joins the shared timeline at the current caption and stays aligned on resume', async () => {
  let settlePlay!: () => void;
  const media = {
    src: '/assets/audio/test-voice.ogg',
    currentTime: 0,
    loop: false,
    preload: 'none' as const,
    volume: 0,
    paused: true,
    play: vi.fn(() => {
      media.paused = false;
      return new Promise<void>((resolve) => { settlePlay = resolve; });
    }),
    pause: () => { media.paused = true; },
  };
  const manager = new AudioManager({ music: {}, effects: {} }, () => media);
  const start = vi.spyOn(gameAudio, 'playNarration').mockImplementation(manager.playNarration.bind(manager));
  const controller = new CreationNarrationController();
  const withVoice = {
    ...DAY_ONE_LIGHT_NARRATION,
    audio: { src: media.src, license: 'Test fixture only' },
  };
  controller.begin(withVoice, true, 0.8);
  const playback = start.mock.results[0].value!;
  controller.tick(2.5);
  expect(controller.captionIndex()).toBe(1);
  settlePlay();
  await playback.ready;
  expect(media.currentTime).toBe(2.5);
  media.currentTime = 5.2;
  expect(controller.tick(0.1)).toBe(5.2);
  expect(controller.captionIndex()).toBe(2);
  controller.pause();
  expect(controller.tick(1)).toBe(5.2);
  controller.resume();
  settlePlay();
  await vi.waitFor(() => {
    media.currentTime = 6;
    expect(controller.tick(0)).toBe(6);
  });
  controller.dispose();
  expect(media.paused).toBe(true);
});

test('the published Day 1 captions play without requesting unavailable media', () => {
  const start = vi.spyOn(gameAudio, 'playNarration');
  const controller = new CreationNarrationController();
  controller.begin(DAY_ONE_LIGHT_NARRATION, true, 0.8);
  controller.tick(3);
  expect(controller.captionIndex()).toBe(1);
  expect(start).not.toHaveBeenCalled();
  controller.dispose();
});
