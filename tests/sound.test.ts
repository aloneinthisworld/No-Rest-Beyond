import { beforeEach, expect, it, vi } from 'vitest';
import { MOST_SOUNDS, VARIATION, createPlayer, loudness } from '../src/sound/player';
import type { Player, Speaker } from '../src/sound/player';

interface Source {
  name: string;
  rate: number;
  stopped: number | null;
  loop: boolean;
}
let started: Source[];
let gains: { value: number; ramps: [number, number][] }[];
let log: string[];
let loads: string[];
let player: Player;

/** The parts of the Web Audio API that the player uses, written down instead of heard. */
function fakeContext() {
  const createGain = () => {
    const gain = { value: 1, ramps: [] as [number, number][] };
    gains.push(gain);
    const node = {
      gain: Object.assign(gain, {
        cancelScheduledValues() {},
        setValueAtTime: (value: number) => (gain.value = value),
        linearRampToValueAtTime: (value: number, at: number) => gain.ramps.push([value, at]),
        setTargetAtTime: (value: number) => (gain.value = value),
      }),
      connect: (to: unknown) => to,
    };
    return node;
  };
  return {
    state: 'running',
    currentTime: 10,
    destination: {},
    resume: async () => {},
    suspend: async () => {},
    decodeAudioData: async (bytes: unknown) => bytes,
    createGain,
    createBufferSource() {
      const made = { buffer: '', loop: false, playbackRate: { value: 1 }, onended: null, connect: (to: unknown) => to };
      const source: Source = { name: '', rate: 1, stopped: null, loop: false };
      return Object.assign(made, {
        start: () => started.push(Object.assign(source, { name: made.buffer, rate: made.playbackRate.value, loop: made.loop })),
        stop: (at = 0) => (source.stopped = at),
      });
    },
  } as unknown as AudioContext;
}

const settle = () => new Promise((done) => setTimeout(done));
beforeEach(() => {
  [started, gains, log, loads] = [[], [], [], []];
  let turn = 0;
  const speaker: Speaker = {
    createContext: vi.fn(fakeContext),
    load: async (name) => {
      loads.push(name);
      if (name.includes('missing')) throw new Error('missing');
      return name as unknown as ArrayBuffer;
    },
    random: () => [0, 0.5, 0.99, 0.2, 0.8][turn++ % 5],
    log: (line) => log.push(line),
  };
  player = createPlayer({ music: 5, sounds: 10, voices: 10 }, speaker);
});

it('is silent before the first touch, and then the music begins', async () => {
  player.music('music_a_01');
  player.play('fight_bite_01');
  await settle();
  expect(started).toEqual([]);
  player.wake();
  await settle();
  expect(started.map(({ name, loop }) => [name, loop])).toEqual([['music_a_01', true]]);
});

it('fades from one music to the next in one second, and the same music just goes on', async () => {
  player.wake();
  player.music('music_a_01');
  await settle();
  player.music('music_a_01');
  player.music('music_b_01');
  await settle();
  expect(started.map(({ name }) => name)).toEqual(['music_a_01', 'music_b_01']);
  expect(started[0].stopped).toBe(11);
  expect(gains[3].ramps).toEqual([[1, 11], [0, 11]]);
  expect(gains[4].ramps).toEqual([[1, 11]]);
});

it('plays only the last music when somebody walks on quickly', async () => {
  player.wake();
  for (const name of ['music_a_01', 'music_b_01', 'music_c_01']) player.music(name);
  await settle();
  expect(started.map(({ name }) => name)).toEqual(['music_c_01']);
});

it('makes the same sound a little different each time, but never a voice', async () => {
  player.wake();
  for (let i = 0; i < 5; i++) player.play('fight_bite_01');
  player.play('voice_rose_01', 'voices');
  await settle();
  const rates = started.map(({ rate }) => rate);
  expect(new Set(rates.slice(0, 5)).size).toBe(5);
  for (const rate of rates) expect(Math.abs(rate - 1)).toBeLessThan(VARIATION.pitch + 1e-9);
  expect(rates[5]).toBe(1);
  expect(loads).toEqual(['fight_bite_01', 'voice_rose_01']);
});

it('stops the oldest sound when there are more than eight', async () => {
  player.wake();
  for (let i = 0; i < MOST_SOUNDS + 2; i++) player.play('fight_bite_01');
  await settle();
  expect(started.filter(({ stopped }) => stopped !== null)).toEqual(started.slice(0, 2));
});

it('writes a missing sound into the log once and stays silent', async () => {
  player.wake();
  player.play('fight_missing_01');
  player.play('fight_missing_01');
  player.music('music_missing_01');
  await settle();
  expect(started).toEqual([]);
  expect(log).toEqual(['Missing sound: fight_missing_01', 'Missing sound: music_missing_01']);
});

it('has an own volume for each group', () => {
  player.wake();
  expect(gains.map(({ value }) => value)).toEqual([loudness(5), 1, 1]);
  player.setVolumes({ music: 0, sounds: 10, voices: 5 });
  expect(gains.map(({ value }) => value)).toEqual([0, 1, loudness(5)]);
});
