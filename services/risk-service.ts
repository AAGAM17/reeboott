import { RelapseLog, deriveUsualTriggerHour } from './streak-service';

export type MoodCode = 'anchored' | 'steady' | 'restless' | 'strained' | 'triggered';

export type MoodLog = {
  id: string;
  timestamp: number;
  mood: MoodCode;
};

export type UrgeLog = {
  id: string;
  timestamp: number;
  intensity: number; // 1-5
};

export type Nudge = {
  id: string;
  scheduledAt: number;
  message: string;
  channel: 'Push' | 'Push + Haptics' | 'VoIP standby';
};

export type PatternInsight = {
  id: string;
  title: string;
  description: string;
  action: string;
};

export type GuardEventCategory = 'Explicit' | 'Piracy' | 'Gambling' | 'Self-harm' | 'Unknown';

export type GuardEvent = {
  id: string;
  hostname: string;
  url: string;
  occurredAt: number;
  category: GuardEventCategory;
  source: 'extension' | 'app' | 'manual';
  metadata?: Record<string, unknown> | null;
};

export type RiskSnapshot = {
  id: string;
  generatedAt: number;
  score: number;
  band: 'Low' | 'Moderate' | 'High';
  moodTrend: 'Improving' | 'Stabilizing' | 'Declining';
  usualTriggerHour: string | null;
  hoursSinceLastUrge: number | null;
  upcomingNudges: Nudge[];
  patternInsights: PatternInsight[];
};

function uuid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function moodScore(mood: MoodCode): number {
  switch (mood) {
    case 'anchored':
      return 4;
    case 'steady':
      return 3;
    case 'restless':
      return 2;
    case 'strained':
      return 1.5;
    case 'triggered':
      return 1;
    default:
      return 2;
  }
}

function computeMoodTrend(logs: MoodLog[]): 'Improving' | 'Stabilizing' | 'Declining' {
  if (logs.length < 3) {
    return 'Stabilizing';
  }
  const recent = logs.slice(-3);
  const previous = logs.slice(-6, -3);
  const avgRecent = recent.reduce((sum, item) => sum + moodScore(item.mood), 0) / recent.length;
  const avgPrevious = previous.length
    ? previous.reduce((sum, item) => sum + moodScore(item.mood), 0) / previous.length
    : avgRecent;

  if (avgRecent > avgPrevious + 0.2) {
    return 'Improving';
  }
  if (avgRecent < avgPrevious - 0.2) {
    return 'Declining';
  }
  return 'Stabilizing';
}

function hoursBetween(later: number, earlier: number): number {
  const diffMs = later - earlier;
  return Math.max(0, Math.round(diffMs / (60 * 60 * 1000)));
}

function determineBand(score: number): 'Low' | 'Moderate' | 'High' {
  if (score >= 70) {
    return 'High';
  }
  if (score >= 35) {
    return 'Moderate';
  }
  return 'Low';
}

function toFuture(date: Date, minutesAhead: number): number {
  return date.getTime() + minutesAhead * 60 * 1000;
}

function formatActionPhrase(hour: string | null): string {
  if (!hour) {
    return 'Lock in an evening wind-down routine.';
  }
  return `Prep a grounding routine before ${hour}.`;
}

export function computeRiskSnapshot(inputs: {
  relapseLogs: RelapseLog[];
  moodLogs: MoodLog[];
  urgeLogs: UrgeLog[];
  guardEvents?: GuardEvent[];
}): RiskSnapshot {
  const now = Date.now();
  const currentHour = new Date(now).getHours();
  const triggerHour = deriveUsualTriggerHour(inputs.relapseLogs);
  const guardEvents = [...(inputs.guardEvents ?? [])].sort((a, b) => a.occurredAt - b.occurredAt);

  const latestMood = inputs.moodLogs.at(-1);
  const moodTrend = computeMoodTrend(inputs.moodLogs);

  let score = 25;

  if (latestMood) {
    score += (5 - moodScore(latestMood.mood)) * 8;
  }

  if (triggerHour) {
    const [rawHour] = triggerHour.split(':');
    const hourNumber = Number(rawHour);
    const normalized = triggerHour.includes('PM') && hourNumber !== 12 ? hourNumber + 12 : hourNumber;
    if (Math.abs(normalized - currentHour) <= 1) {
      score += 25;
    } else if (Math.abs(normalized - currentHour) <= 3) {
      score += 12;
    }
  }

  const lastRelapse = inputs.relapseLogs.filter((log) => log.outcome === 'relapse').at(-1);
  if (lastRelapse) {
    const hoursSinceRelapse = hoursBetween(now, lastRelapse.timestamp);
    score += Math.max(0, 24 - Math.min(hoursSinceRelapse, 24));
  }

  const lastGuardEvent = guardEvents.at(-1);
  if (lastGuardEvent) {
    const hoursSinceGuard = hoursBetween(now, lastGuardEvent.occurredAt);
    if (hoursSinceGuard <= 1) {
      score += 28;
    } else if (hoursSinceGuard <= 6) {
      score += 18;
    } else if (hoursSinceGuard <= 24) {
      score += 9;
    }
  }

  const guardEventsPastWeek = guardEvents.filter(
    (event) => now - event.occurredAt <= 7 * 24 * 60 * 60 * 1000
  );
  if (guardEventsPastWeek.length >= 3) {
    score += Math.min(18, guardEventsPastWeek.length * 3);
  }

  const band = determineBand(score);

  const lastUrge = inputs.urgeLogs.at(-1);
  const hoursSinceLastUrge = lastUrge ? hoursBetween(now, lastUrge.timestamp) : null;

  const upcomingNudges: Nudge[] = [];
  const baseMinutes = band === 'High' ? [10, 30] : band === 'Moderate' ? [30, 90] : [90, 180];
  baseMinutes.forEach((min, index) => {
    upcomingNudges.push({
      id: `${now}-${index}`,
      scheduledAt: toFuture(new Date(now), min),
      message:
        index === 0
          ? 'This hour is usually tough. Start a grounding reset?'
          : 'Want a quick encouragement card to stay anchored?',
      channel: index === 0 ? 'Push + Haptics' : 'Push',
    });
  });

  const patternInsights: PatternInsight[] = [];
  patternInsights.push(...buildGuardInsights(guardEvents));
  if (triggerHour) {
    patternInsights.push({
      id: uuid(),
      title: 'Late-hour sensitivity',
      description: `Relapses most often surface near ${triggerHour}.`,
      action: formatActionPhrase(triggerHour),
    });
  }

  const relapseByWeekday = inputs.relapseLogs
    .filter((log) => log.outcome === 'relapse')
    .reduce<Record<number, number>>((acc, log) => {
      const weekday = new Date(log.timestamp).getDay();
      acc[weekday] = (acc[weekday] ?? 0) + 1;
      return acc;
    }, {});

  if (Object.keys(relapseByWeekday).length) {
    const [weekday] = Object.entries(relapseByWeekday).sort((a, b) => Number(b[1]) - Number(a[1]))[0];
    const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    patternInsights.push({
      id: uuid(),
      title: `${weekdayNames[Number(weekday)]} pressure`,
      description: `Risk spikes on ${weekdayNames[Number(weekday)]} evenings.`,
      action: 'Queue an accountability check-in earlier in the day.',
    });
  }

  if (!patternInsights.length) {
    patternInsights.push({
      id: uuid(),
      title: 'Signals calibrating',
      description: 'Keep logging moods and urges to teach the engine faster.',
      action: 'Add at least two mood check-ins today.',
    });
  }

  return {
    id: uuid(),
    generatedAt: now,
    score: Math.min(95, Math.round(score)),
    band,
    moodTrend,
    usualTriggerHour: triggerHour,
    hoursSinceLastUrge,
    upcomingNudges,
    patternInsights,
  };
}

function buildGuardInsights(events: GuardEvent[]): PatternInsight[] {
  if (!events.length) {
    return [];
  }

  const now = Date.now();
  const recent = events.filter((event) => now - event.occurredAt <= 14 * 24 * 60 * 60 * 1000);
  if (!recent.length) {
    return [];
  }

  const insights: PatternInsight[] = [];

  const hostCounts = recent.reduce<Record<string, number>>((acc, event) => {
    acc[event.hostname] = (acc[event.hostname] ?? 0) + 1;
    return acc;
  }, {});
  const hostEntry = Object.entries(hostCounts).sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  if (hostEntry) {
    const [host, count] = hostEntry;
    insights.push({
      id: uuid(),
      title: `Guarded: ${host}`,
      description: `The guard extension intercepted ${count} attempt${count === 1 ? '' : 's'} recently.`,
      action: 'Plan a replacement habit before opening distraction tabs.',
    });
  }

  const hourBuckets = recent.reduce<Record<number, number>>((acc, event) => {
    const hour = new Date(event.occurredAt).getHours();
    acc[hour] = (acc[hour] ?? 0) + 1;
    return acc;
  }, {});
  const hourEntry = Object.entries(hourBuckets).sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  if (hourEntry) {
    const [hour, count] = hourEntry;
    const label = formatHourLabel(Number(hour));
    insights.push({
      id: uuid(),
      title: `${label} browsing spike`,
      description: `Guard rails tripped ${count} time${count === 1 ? '' : 's'} around ${label}.`,
      action: 'Schedule an accountability ping before that window.',
    });
  }

  return insights;
}

function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const base = normalized % 12 === 0 ? 12 : normalized % 12;
  const suffix = normalized < 12 ? 'AM' : 'PM';
  return `${base} ${suffix}`;
}
