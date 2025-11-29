import * as Speech from 'expo-speech';

const DEFAULT_RATE = 0.96;
const DEFAULT_PITCH = 1.0;
const DEFAULT_LANGUAGE = 'en-US';

export function speakIfEnabled(
  text: string,
  enabled: boolean,
  options?: { preamble?: string; rate?: number; pitch?: number }
): void {
  if (!enabled) {
    return;
  }

  const trimmed = text?.trim();
  const preamble = options?.preamble?.trim();
  const payload = [preamble, trimmed].filter(Boolean).join(' ');

  if (!payload.length) {
    return;
  }

  try {
    Speech.stop();
    Speech.speak(payload, {
      rate: options?.rate ?? DEFAULT_RATE,
      pitch: options?.pitch ?? DEFAULT_PITCH,
      language: DEFAULT_LANGUAGE,
    });
  } catch (error) {
    console.warn('[voice] Failed to speak message', error);
  }
}

export function stopVoice(): void {
  try {
    Speech.stop();
  } catch (error) {
    console.warn('[voice] Failed to stop speech', error);
  }
}
