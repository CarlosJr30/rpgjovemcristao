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
  private stalledSeconds = 0;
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
      const mediaTime = this.playback.currentTime;
      if (mediaTime > this.elapsed) {
        this.stalledSeconds = 0;
        this.elapsed = Math.min(this.sequence.duration, mediaTime);
        return this.elapsed;
      }
      this.stalledSeconds += Math.max(0, dt);
      if (this.stalledSeconds < 1.5) return this.elapsed;
      this.stopCurrent();
    }
    this.elapsed = Math.min(this.sequence.duration, this.elapsed + Math.max(0, dt));
    return this.elapsed;
  }

  pause() {
    if (!this.sequence || this.paused) return;
    if (this.voiceReady && this.playback)
      this.elapsed = Math.min(this.sequence.duration, Math.max(this.elapsed, this.playback.currentTime));
    this.paused = true;
    this.generation++;
    this.voiceReady = false;
    this.playback?.pause();
  }

  resume() {
    if (!this.sequence || !this.paused) return;
    this.paused = false;
    const playback = this.playback;
    if (playback) this.followVoice(playback, playback.resume());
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
    const playback = gameAudio.playNarration(sequence.audio, this.volume);
    if (!playback) return;
    this.playback = playback;
    this.followVoice(playback, playback.ready);
  }

  private followVoice(playback: NarrationPlayback, ready: Promise<boolean>) {
    const generation = ++this.generation;
    this.voiceReady = false;
    const finish = (playing: boolean) => {
      if (generation !== this.generation || this.playback !== playback) return;
      // A slow load or late opt-in seeks the voice to the scene already shown.
      if (playing && (Math.abs(this.elapsed - playback.currentTime) < 0.05 ||
          playback.seek(this.elapsed))) {
        this.voiceReady = true;
        this.stalledSeconds = 0;
      } else {
        this.stopCurrent();
      }
    };
    void ready.then(finish, () => finish(false));
  }

  private stopCurrent() {
    this.generation++;
    this.playback?.stop();
    this.playback = undefined;
    this.voiceReady = false;
    this.stalledSeconds = 0;
  }

  private clampVolume(value: number) {
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  }
}
