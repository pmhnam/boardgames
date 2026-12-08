/*
 * Which microphone the viewer speaks into and which speakers they hear the call through. Null
 * means whatever the system uses, which is also what a choice falls back to once its device is
 * gone: unplugged headphones are not a reason to hear nothing.
 */

export interface DeviceChoice {
  input: string | null;
  output: string | null;
}

export interface DeviceOption {
  id: string;
  label: string;
}

const STORAGE_KEY = 'bgp.voice.devices';

const NO_CHOICE: DeviceChoice = { input: null, output: null };

/** Reads a saved choice, ignoring anything that is not one. */
export function parseChoice(raw: string | null): DeviceChoice {
  if (!raw) return NO_CHOICE;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return NO_CHOICE;
    const { input, output } = value as Record<string, unknown>;
    return {
      input: typeof input === 'string' && input !== '' ? input : null,
      output: typeof output === 'string' && output !== '' ? output : null,
    };
  } catch {
    return NO_CHOICE;
  }
}

export function loadChoice(): DeviceChoice {
  try {
    return parseChoice(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage refused, as in some private windows: nothing was saved.
    return NO_CHOICE;
  }
}

export function saveChoice(choice: DeviceChoice): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // Not kept for next time, but still used now.
  }
}

/**
 * The devices of one kind as a list to choose from. The system's own "default" entry is left
 * out: the list starts with a choice of its own that means the same. A device the browser will
 * not name yet (before the microphone is allowed) gets a number instead.
 */
export function deviceOptions(
  devices: readonly Pick<MediaDeviceInfo, 'deviceId' | 'kind' | 'label'>[],
  kind: 'audioinput' | 'audiooutput',
  unnamed: (index: number) => string,
): DeviceOption[] {
  return devices
    .filter(
      (device) => device.kind === kind && device.deviceId !== '' && device.deviceId !== 'default',
    )
    .map((device, index) => ({ id: device.deviceId, label: device.label || unnamed(index + 1) }));
}

/** The chosen device if it is still there, or null for the system's. */
export function availableChoice(
  options: readonly DeviceOption[],
  chosen: string | null,
): string | null {
  return chosen !== null && options.some((option) => option.id === chosen) ? chosen : null;
}

/** Whether this browser can send sound to a speaker other than the system's. Safari cannot. */
export function outputSelectable(): boolean {
  return typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
}
