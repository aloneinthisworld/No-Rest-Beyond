import { describe, expect, it } from 'vitest';
import { START, loadSettings, saveSettings } from '../src/save/settings';

const memory = (start: Record<string, string> = {}) => {
  const data = { ...start };
  return { getItem: (key: string) => data[key] ?? null, setItem: (key: string, value: string) => void (data[key] = value) };
};
const broken = {
  getItem: (): string | null => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

describe('the settings on this device', () => {
  it('start with shake on and normal speed, and remember changes', () => {
    const device = memory();
    expect(loadSettings(device)).toEqual(START);
    saveSettings({ ...START, shake: false, fast: true, music: 0, textSize: 2 }, device);
    expect(loadSettings(device)).toEqual({ ...START, shake: false, fast: true, music: 0, textSize: 2 });
  });

  it('still load from the first format, which had no speed', () => {
    expect(loadSettings(memory({ 'no-rest-beyond-settings': '{"shake":false}' }))).toEqual({ ...START, shake: false });
  });

  it('never stop the game when the device refuses or the text is damaged', () => {
    expect(loadSettings(broken)).toEqual(START);
    expect(() => saveSettings(START, broken)).not.toThrow();
    expect(loadSettings(memory({ 'no-rest-beyond-settings': '{oops' }))).toEqual(START);
    expect(loadSettings(memory({ 'no-rest-beyond-settings': 'null' }))).toEqual(START);
    expect(loadSettings(memory({ 'no-rest-beyond-settings': '{"shake":"x","music":11,"voices":-1,"textSize":0.5}' }))).toEqual(START);
  });
});
