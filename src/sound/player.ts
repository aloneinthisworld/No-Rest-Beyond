import type { Settings } from '../save/settings';
import { LOUDEST } from '../save/settings';

export type Group = 'music' | 'sounds' | 'voices';

/** Music changes this slowly, in seconds. */
export const CROSSFADE = 1;
/** More sounds at once are only noise. */
export const MOST_SOUNDS = 8;
/** A repeated sound is up to this much higher or lower, and up to this much quieter. */
export const VARIATION = { pitch: 0.07, volume: 0.2 };

export interface Player {
  /** A browser allows sound only after the first touch or key. */
  wake(): void;
  /** Plays a file of public/sound, written without .mp3. */
  play(name: string, group?: 'sounds' | 'voices'): void;
  /** Fades to other music, or to silence. The same music just goes on. */
  music(name: string | null): void;
  /** After a change in the settings. */
  setVolumes(settings: Volumes): void;
  /** Everything waits while the player looks at something else. */
  pause(waits: boolean): void;
}

type Volumes = Pick<Settings, Group>;
/** What the player needs from the browser, so that tests can use their own. */
export interface Speaker {
  createContext(): AudioContext;
  /** Rejects when there is no such file. */
  load(name: string): Promise<ArrayBuffer>;
  random(): number;
  log(line: string): void;
}

export const browserSpeaker: Speaker = {
  createContext: () => new AudioContext(),
  async load(name) {
    // Relative, so that it also works inside an app.
    const answer = await fetch(`sound/${name}.mp3`);
    // Some servers answer with a page when a file is missing.
    if (!answer.ok || answer.headers.get('content-type')?.startsWith('text/html')) throw new Error('missing');
    return answer.arrayBuffer();
  },
  random: Math.random,
  log: (line) => console.info(line),
};

/** Quiet steps should sound even, so the volume is squared. */
export const loudness = (setting: number) => (setting / LOUDEST) ** 2;

export function createPlayer(volumes: Volumes, speaker: Speaker = browserSpeaker): Player {
  let context: AudioContext | null = null;
  let groups: Record<Group, GainNode> | null = null;
  let now = { ...volumes };
  let waits = false;
  const files = new Map<string, Promise<AudioBuffer | null>>();
  const playing: AudioBufferSourceNode[] = [];
  let wanted: string | null = null;
  let current: { gain: GainNode; source: AudioBufferSourceNode } | null = null;

  /** Every file is loaded once. A missing one is silent, and written down once. */
  function fileOf(name: string): Promise<AudioBuffer | null> {
    let file = files.get(name);
    if (!file) {
      file = speaker
        .load(name)
        .then((bytes) => context!.decodeAudioData(bytes))
        .catch(() => {
          speaker.log(`Missing sound: ${name}`);
          return null;
        });
      files.set(name, file);
    }
    return file;
  }

  function fadeOut(): void {
    if (!current || !context) return;
    const { gain, source } = current;
    const at = context.currentTime;
    gain.gain.cancelScheduledValues(at);
    gain.gain.setValueAtTime(gain.gain.value, at);
    gain.gain.linearRampToValueAtTime(0, at + CROSSFADE);
    source.stop(at + CROSSFADE);
    current = null;
  }

  async function startMusic(name: string): Promise<void> {
    const file = await fileOf(name);
    // Something else may have been asked for while this one was loading.
    if (wanted !== name || !context || !groups || current) return;
    if (!file) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = file;
    source.loop = true;
    source.connect(gain).connect(groups.music);
    const at = context.currentTime;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + CROSSFADE);
    source.start();
    current = { gain, source };
  }

  return {
    wake() {
      if (!context) {
        try {
          context = speaker.createContext();
        } catch (error) {
          speaker.log(`No sound on this device: ${error}`);
          return;
        }
        const groupOf = (group: Group) => {
          const gain = context!.createGain();
          gain.gain.value = loudness(now[group]);
          gain.connect(context!.destination);
          return gain;
        };
        groups = { music: groupOf('music'), sounds: groupOf('sounds'), voices: groupOf('voices') };
        if (wanted) void startMusic(wanted);
      }
      if (context.state !== 'running' && !waits) void context.resume();
    },
    async play(name, group = 'sounds') {
      if (!context || waits) return;
      const file = await fileOf(name);
      if (!file || !groups) return;
      if (playing.length >= MOST_SOUNDS) playing.shift()!.stop();
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = file;
      // A voice keeps its own height. Everything else is never twice the same.
      if (group === 'sounds') {
        source.playbackRate.value = 1 + (2 * speaker.random() - 1) * VARIATION.pitch;
        gain.gain.value = 1 - speaker.random() * VARIATION.volume;
      }
      source.connect(gain).connect(groups[group]);
      source.onended = () => {
        const at = playing.indexOf(source);
        if (at >= 0) playing.splice(at, 1);
      };
      playing.push(source);
      source.start();
    },
    music(name) {
      if (name === wanted) return;
      wanted = name;
      fadeOut();
      if (name && context) void startMusic(name);
    },
    setVolumes(settings) {
      now = { ...settings };
      if (!context || !groups) return;
      for (const group of ['music', 'sounds', 'voices'] as const) {
        groups[group].gain.setTargetAtTime(loudness(now[group]), context.currentTime, 0.05);
      }
    },
    pause(stops) {
      waits = stops;
      if (context) void (stops ? context.suspend() : context.resume());
    },
  };
}
