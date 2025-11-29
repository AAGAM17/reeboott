export type FocusCue = {
  id: string;
  prompt: string;
  source: string;
  microAction: string;
};

const FOCUS_CUES: FocusCue[] = [
  {
    id: 'deep-work-reset',
    prompt: 'Clarity follows a single next action. Choose one meaningful task and commit to just ten focused minutes.',
    source: 'Deep Work cadence',
    microAction: 'Write the next micro-step in your notes app, start a ten-minute timer, and silence notifications until it rings.',
  },
  {
    id: 'energy-check',
    prompt: 'Energy makes or breaks momentum. Notice your body and decide how to recharge or channel that feeling productively.',
    source: 'Somatic productivity cue',
    microAction: 'Take three slow belly breaths, stretch your spine, and log a quick energy score from 1-5 to spot trends later.',
  },
  {
    id: 'micro-plan',
    prompt: 'A two-minute plan saves hours. Visualize what “done” looks like before you touch your keyboard.',
    source: 'Plan-first ritual',
    microAction: 'Draft a quick checklist with the outcome, key steps, and blocking risks. Share it with an accountability partner if possible.',
  },
  {
    id: 'identity-shift',
    prompt: 'You are someone who follows through. Let your identity guide this next choice, not the last distraction.',
    source: 'Identity-based habit cue',
    microAction: 'Say out loud: “I protect my focus.” Then eliminate one distraction in your environment right now.',
  },
  {
    id: 'celebrate-progress',
    prompt: 'Progress compounds when noticed. Honor the small win from the last 24 hours.',
    source: 'Momentum reflection',
    microAction: 'Log one highlight in your streak journal and send a “win” text to the person rooting for you.',
  },
  {
    id: 'evening-shutdown',
    prompt: 'Wrap today with intention so tomorrow starts lighter.',
    source: 'Shutdown sequence',
    microAction: 'List three unfinished items, schedule when you will handle them, and close your laptop with gratitude for the effort spent.',
  },
];

function dateKey(date: Date): number {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return Math.floor(start.getTime() / (24 * 60 * 60 * 1000));
}

export function getFocusCueForDate(date: Date = new Date()): FocusCue {
  const key = dateKey(date);
  const index = key % FOCUS_CUES.length;
  return FOCUS_CUES[index];
}

export function getFocusCues(): FocusCue[] {
  return FOCUS_CUES;
}

// Backwards-compatibility layer: expose an `Affirmation` shape and the
// original helper names so the app can switch from faith content to focus
// cues without touching many files.
export type Affirmation = {
  id: string;
  scripture: string; // maps to `prompt`
  reference: string; // maps to `source`
  prayer: string; // maps to `microAction`
};

export function getAffirmationForDate(date: Date = new Date()): Affirmation {
  const cue = getFocusCueForDate(date);
  return {
    id: cue.id,
    scripture: cue.prompt,
    reference: cue.source,
    prayer: cue.microAction,
  };
}

export function getAffirmations(): Affirmation[] {
  return getFocusCues().map((c) => ({
    id: c.id,
    scripture: c.prompt,
    reference: c.source,
    prayer: c.microAction,
  }));
}
