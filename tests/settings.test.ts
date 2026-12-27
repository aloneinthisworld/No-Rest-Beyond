import { describe, expect, it } from 'vitest';
import { loadSettings, saveSettings } from '../src/save/settings';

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
    expect(loadSettings(device)).toEqual({ shake: true, fast: false });
    saveSettings({ shake: false, fast: true }, device);
    expect(loadSettings(device)).toEqual({ shake: false, fast: true });
  });

  it('still load from the first format, which had no speed', () => {
    expect(loadSettings(memory({ 'no-rest-beyond-settings': '{"shake":false}' }))).toEqual({ shake: false, fast: false });
  });

  it('never stop the game when the device refuses or the text is damaged', () => {
    expect(loadSettings(broken)).toEqual({ shake: true, fast: false });
    expect(() => saveSettings({ shake: false, fast: true }, broken)).not.toThrow();
    expect(loadSettings(memory({ 'no-rest-beyond-settings': '{oops' }))).toEqual({ shake: true, fast: false });
    expect(loadSettings(memory({ 'no-rest-beyond-settings': 'null' }))).toEqual({ shake: true, fast: false });
    expect(loadSettings(memory({ 'no-rest-beyond-settings': '{"shake":"x"}' }))).toEqual({ shake: true, fast: false });
  });
});
