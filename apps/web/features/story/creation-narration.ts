import type { AudioAsset } from '../journey/audio/audio-assets';
import type { NarrationPlayback } from '../journey/audio/audio-manager';
import { gameAudio } from '../journey/audio/audio-manager';
import { SEPARATION_SECONDS } from './creation-day-one-world';

export type CreationCaptionCue = Readonly<{
  start: number;
  end: number;
  text: string;
}>;

export type CreationNarrationSequence = Readonly<{
  eventId: string;
  duration: number;
  audio?: AudioAsset;
  captions: readonly CreationCaptionCue[];
}>;

/** Existing Day 1 text remains usable with or without an approved voice file. */
export const DAY_ONE_LIGHT_NARRATION: CreationNarrationSequence = {
  eventId: 'creation.day-1.light-observation',
  duration: SEPARATION_SECONDS,
  captions: [
    { start: 0, end: 2, text: 'O relato começa em trevas.' },
    { start: 2, end: 5, text: 'Deus diz que haja luz. A luz aparece.' },
    { start: 5, end: 8, text: 'Deus separa a luz das trevas e as chama Dia e Noite.' },
  ],
};

export class CreationNarrationController {
  private sequence: CreationNarrationSequence | undefined;
  private lastSequence: CreationNarrationSequence | undefined;
  private playback: NarrationPlayback | undefined;
  private elapsed = 0;
  private audioOffset = 0;
  private generation = 0;
  private voiceReady = false;
  private paused = false;
  private enabled = false;
  private volume = 0.8;

  begin(sequence: CreationNarrationSequence, enabled: boolean, volume: number) {
    this.stopCurrent();
    this.sequence = sequence;
    this.lastSequence = sequence;
    this.elapsed = 0;
    this.paused = false;
    this.enabled = enabled;
    this.volume = this.clampVolume(volume);
    if (enabled) this.startVoice();
  }

  tick(dt: number) {
    if (!this.sequence || this.paused) return this.currentTime;
    if (this.voiceReady && this.playback && !this.playback.paused) {
      this.elapsed = Math.max(this.elapsed, this.playback.currentTime + this.audioOffset);
    } else {
      this.elapsed += Math.max(0, dt);
    }
    this.elapsed = Math.min(this.sequence.duration, this.elapsed);
    return this.elapsed;
  }

  pause() {
    if (!this.sequence || this.paused) return;
    if (this.voiceReady && this.playback)
      this.elapsed = Math.max(this.elapsed, this.playback.currentTime + this.audioOffset);
    this.paused = true;
    this.playback?.pause();
  }

  resume() {
    if (!this.sequence || !this.paused) return;
    this.paused = false;
    const playback = this.playback;
    const generation = this.generation;
    if (!playback) {
      if (this.enabled) this.startVoice();
      return;
    }
    void playback.resume().then((ready) => {
      if (generation !== this.generation || this.playback !== playback) return;
      if (ready) {
        this.audioOffset = Math.max(0, this.elapsed - playback.currentTime);
        this.voiceReady = true;
      } else {
        playback.stop();
        this.playback = undefined;
        this.voiceReady = false;
      }
    });
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.playback) this.playback.setMuted(!enabled);
    else if (enabled && this.sequence && !this.paused) this.startVoice();
  }

  setVolume(value: number) {
    this.volume = this.clampVolume(value);
    this.playback?.setVolume(this.volume);
  }

  repeatLast() {
    if (!this.lastSequence) return false;
    this.begin(this.lastSequence, this.enabled, this.volume);
    return true;
  }

  end() {
    this.stopCurrent();
    this.sequence = undefined;
    this.elapsed = 0;
    this.paused = false;
  }

  dispose() {
    this.end();
    this.lastSequence = undefined;
  }

  captionIndex() {
    if (!this.sequence) return -1;
    return this.sequence.captions.findIndex(
      ({ start, end }) => this.elapsed >= start && this.elapsed < end,
    );
  }

  get currentTime() { return this.elapsed; }
  get duration() { return this.sequence?.duration ?? 0; }
  get isPaused() { return this.paused; }
  get hasSequence() { return Boolean(this.sequence); }
  get canRepeat() { return Boolean(this.lastSequence); }
  get hasVoice() { return Boolean(this.sequence?.audio); }

  private startVoice() {
    const sequence = this.sequence;
    if (!sequence?.audio || !this.enabled || this.paused) return;
    const generation = this.generation;
    const playback = gameAudio.playNarration(sequence.audio, this.volume, this.elapsed);
    if (!playback) return;
    this.playback = playback;
    this.voiceReady = false;
    void playback.ready.then((ready) => {
      if (generation !== this.generation || this.playback !== playback) return;
      if (ready) {
        this.audioOffset = Math.max(0, this.elapsed - playback.currentTime);
        this.voiceReady = true;
      } else {
        this.playback = undefined;
        this.voiceReady = false;
      }
    });
  }

  private stopCurrent() {
    this.generation++;
    this.playback?.stop();
    this.playback = undefined;
    this.voiceReady = false;
    this.audioOffset = 0;
  }

  private clampVolume(value: number) {
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  }
}
