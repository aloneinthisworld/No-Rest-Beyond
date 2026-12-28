export interface Settings {
  /** From 0 to 10. */
  music: number;
  sounds: number;
  voices: number;
  /** 0 slow, 1 normal, 2 fast. */
  textSpeed: number;
  /** 0 normal, 1 big, 2 very big. */
  textSize: number;
  shake: boolean;
  /** Fights are shown at double speed. */
  fast: boolean;
}

/** The part of localStorage that is needed, so that tests can use their own. */
type Device = Pick<Storage, 'getItem' | 'setItem'>;

const KEY = 'no-rest-beyond-settings';
export const LOUDEST = 10;
export const START: Settings = { music: 7, sounds: 8, voices: 8, textSpeed: 1, textSize: 0, shake: true, fast: false };
/** The highest number for each setting that is a number. */
export const HIGHEST = { music: LOUDEST, sounds: LOUDEST, voices: LOUDEST, textSpeed: 2, textSize: 2 };

/** A browser may refuse to save or load. The game then goes on with the start settings. */
export function loadSettings(device?: Device): Settings {
  const settings = { ...START };
  try {
    const saved = JSON.parse((device ?? localStorage).getItem(KEY) ?? '{}') as Record<string, unknown> | null;
    for (const name of ['shake', 'fast'] as const) {
      const value = saved?.[name];
      if (typeof value === 'boolean') settings[name] = value;
    }
    for (const name of Object.keys(HIGHEST) as (keyof typeof HIGHEST)[]) {
      const value = saved?.[name];
      if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= HIGHEST[name]) settings[name] = value;
    }
  } catch {
    // The start settings are good.
  }
  return settings;
}

export function saveSettings(settings: Settings, device?: Device): void {
  try {
    (device ?? localStorage).setItem(KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Settings are not saved on this device.', error);
  }
}
