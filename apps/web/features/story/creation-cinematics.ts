import type { SoundEffect } from '../journey/audio/audio-assets';
import { gameAudio } from '../journey/audio/audio-manager';
import {
  CreationNarrationController,
  type CreationNarrationSequence,
} from './creation-narration';

export type CinematicResult = 'finished' | 'skipped' | 'cancelled';
export type CinematicState = 'exploring' | 'preparing' | 'playing' | 'paused' | 'restoring';

export type CinematicSequence = CreationNarrationSequence & {
  /** Ordered by time. Effects are played once per presentation. */
  effects?: readonly { at: number; effect: SoundEffect }[];
  completesObservation?: boolean;
};

type Presentation = {
  /** Capture temporary scene state before starting any tracks. */
  prepare(): void;
  frame(time: number, dt: number): void;
  restore(progress: number, result: CinematicResult): void;
  end(result: CinematicResult): void;
  returnSeconds: number;
};

/** Runs on the renderer's frame loop. Scene adapters own their Three.js resources. */
export class CreationCinematics {
  private run?: { sequence: CinematicSequence; view: Presentation; nextEffect: number };
  private restoring?: { result: CinematicResult; elapsed: number };
  private userPaused = false;
  private suspended = false;
  private phase: CinematicState = 'exploring';

  constructor(readonly narration = new CreationNarrationController()) {}

  get state() { return this.phase; }
  get active() { return this.phase !== 'exploring'; }
  get captionIndex() { return this.narration.captionIndex(); }

  start(sequence: CinematicSequence, view: Presentation, voice: boolean, volume: number) {
    if (this.active || this.suspended) return false;
    this.phase = 'preparing';
    this.run = { sequence, view, nextEffect: 0 };
    try {
      view.prepare();
      this.narration.begin(sequence, voice, volume);
      this.phase = 'playing';
      return true;
    } catch {
      this.cancel();
      return false;
    }
  }

  tick(dt: number, poseDelta = dt) {
    const run = this.run;
    if (!run || this.suspended) return;
    try {
      if (this.restoring) {
        const { result } = this.restoring;
        this.restoring.elapsed += dt;
        const progress = run.view.returnSeconds > 0
          ? Math.min(1, this.restoring.elapsed / run.view.returnSeconds)
          : 1;
        run.view.restore(progress, result);
        if (progress === 1) this.end(result);
      } else if (this.state === 'playing') {
        const time = this.narration.tick(dt);
        run.view.frame(time, poseDelta);
        const effects = run.sequence.effects ?? [];
        while (run.nextEffect < effects.length && effects[run.nextEffect].at <= time) {
          const { effect } = effects[run.nextEffect++];
          try {
            gameAudio.playEffect(effect);
          } catch {
            // An optional effect cannot interrupt the observation.
          }
        }
        if (time >= run.sequence.duration) this.beginRestore('finished');
      }
    } catch {
      this.cancel();
    }
  }

  setPaused(paused: boolean) {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    this.userPaused = paused;
    this.syncPause();
  }

  setSuspended(suspended: boolean) {
    this.suspended = suspended;
    this.syncPause();
  }

  private syncPause() {
    const paused = this.userPaused || this.suspended;
    if (paused && this.state === 'playing') {
      this.narration.pause();
      this.phase = 'paused';
    } else if (!paused && this.state === 'paused') {
      this.narration.resume();
      this.phase = 'playing';
    }
  }

  repeat() {
    if (!this.run || this.restoring || this.suspended) return false;
    if (!this.narration.repeatLast()) return false;
    this.run.nextEffect = 0;
    this.userPaused = false;
    this.phase = 'playing';
    return true;
  }

  skip(immediate = false) {
    if (immediate && this.state === 'restoring') {
      this.completeReturn('skipped');
      return;
    }
    if (this.state !== 'playing' && this.state !== 'paused') return;
    this.beginRestore('skipped');
    if (immediate) this.completeReturn('skipped');
  }

  private completeReturn(result: CinematicResult) {
    try {
      this.run?.view.restore(1, result);
    } catch {
      this.cancel();
      return;
    }
    this.end(result);
  }

  private beginRestore(result: CinematicResult) {
    this.phase = 'restoring';
    this.restoring = { result, elapsed: 0 };
    this.narration.end();
  }

  cancel(notify = true) {
    if (!this.run) return;
    try {
      this.run.view.restore(1, 'cancelled');
    } catch {
      // A failed renderer must still release narration and return control.
    } finally {
      this.end('cancelled', notify);
    }
  }

  private end(result: CinematicResult, notify = true) {
    const run = this.run;
    this.run = undefined;
    this.restoring = undefined;
    this.userPaused = false;
    this.phase = 'exploring';
    this.narration.dispose();
    if (notify) run?.view.end(result);
  }
}
