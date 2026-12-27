export interface Settings {
  shake: boolean;
  /** Fights are shown at double speed. */
  fast: boolean;
}

/** The part of localStorage that is needed, so that tests can use their own. */
type Device = Pick<Storage, 'getItem' | 'setItem'>;

const KEY = 'no-rest-beyond-settings';
const START: Settings = { shake: true, fast: false };

/** A browser may refuse to save or load. The game then goes on with the start settings. */
export function loadSettings(device?: Device): Settings {
  try {
    const saved: unknown = JSON.parse((device ?? localStorage).getItem(KEY) ?? '{}');
    const { shake, fast } = saved as Partial<Settings>;
    return {
      shake: typeof shake === 'boolean' ? shake : START.shake,
      fast: typeof fast === 'boolean' ? fast : START.fast,
    };
  } catch {
    return { ...START };
  }
}

export function saveSettings(settings: Settings, device?: Device): void {
  try {
    (device ?? localStorage).setItem(KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Settings are not saved on this device.', error);
  }
}
