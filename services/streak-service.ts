export type RelapseOutcome = 'win' | 'relapse';

export type RelapseLog = {
  id: string;
  timestamp: number;
  outcome: RelapseOutcome;
  note?: string;
};

export type StreakSummary = {
  current: number;
  longest: number;
  lastWinAt?: number;
  lastRelapseAt?: number;
};

function uuid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeLogs(logs: RelapseLog[]): RelapseLog[] {
  return [...logs].sort((a, b) => a.timestamp - b.timestamp);
}

function startOfDay(value: Date): Date {
  const clone = new Date(value);
  clone.setHours(0, 0, 0, 0);
  return clone;
}

function differenceInCalendarDays(later: Date, earlier: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const startLater = startOfDay(later).getTime();
  const startEarlier = startOfDay(earlier).getTime();
  return Math.round((startLater - startEarlier) / msPerDay);
}

function formatDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createRelapseLog(outcome: RelapseOutcome, note?: string): RelapseLog {
  return {
    id: uuid(),
    timestamp: Date.now(),
    outcome,
    note,
  };
}

function createDatedLog(params: {
  outcome: RelapseOutcome;
  date: Date;
  note?: string;
}): RelapseLog {
  return {
    id: uuid(),
    timestamp: params.date.getTime(),
    outcome: params.outcome,
    note: params.note,
  };
}

export function createRelapseLogAt(date: Date, note?: string): RelapseLog {
  return createDatedLog({ outcome: 'relapse', date, note });
}

export function createWinLogAt(date: Date, note?: string): RelapseLog {
  return createDatedLog({ outcome: 'win', date, note });
}

export function setStreakToDays(logs: RelapseLog[], days: number, note?: string): RelapseLog[] {
  const clampedDays = Math.max(0, Math.floor(days));
  const ordered = normalizeLogs(logs);
  const todayStart = startOfDay(new Date());
  const targetRelapseDate = new Date(todayStart);
  targetRelapseDate.setDate(todayStart.getDate() - clampedDays);

  const preserved = ordered.filter((log) => log.timestamp < targetRelapseDate.getTime());

  const rebuilt: RelapseLog[] = [...preserved];
  rebuilt.push(createRelapseLogAt(targetRelapseDate, note));

  for (let offset = 1; offset <= clampedDays; offset += 1) {
    const winDate = new Date(targetRelapseDate);
    winDate.setDate(winDate.getDate() + offset);
    winDate.setHours(12, 0, 0, 0);
    rebuilt.push(createWinLogAt(winDate));
  }

  return normalizeLogs(rebuilt);
}

export function computeStreakSummary(logs: RelapseLog[]): StreakSummary {
  if (!logs.length) {
    return { current: 0, longest: 0 };
  }

  const ordered = normalizeLogs(logs);
  let current = 0;
  let longest = 0;
  let lastWinAt: number | undefined;
  let lastRelapseAt: number | undefined;

  let streakCounter = 0;

  for (const entry of ordered) {
    if (entry.outcome === 'relapse') {
      lastRelapseAt = entry.timestamp;
      streakCounter = 0;
    } else {
      streakCounter += 1;
      lastWinAt = entry.timestamp;
      if (streakCounter > longest) {
        longest = streakCounter;
      }
    }
  }

  // Determine current streak by walking backwards until relapse or gap > 1 day.
  const today = new Date();
  const entriesByDate = ordered.reduce<Record<string, RelapseLog[]>>((acc, log) => {
    const key = formatDateKey(log.timestamp);
    acc[key] = acc[key] ? [...acc[key], log] : [log];
    return acc;
  }, {});

  let runningDate = new Date();
  let runningStreak = 0;
  while (true) {
    const key = formatDateKey(runningDate.getTime());
    const dayLogs = entriesByDate[key];
    if (!dayLogs) {
      break;
    }
    const hasRelapse = dayLogs.some((item) => item.outcome === 'relapse');
    if (hasRelapse) {
      break;
    }
    const hasWin = dayLogs.some((item) => item.outcome === 'win');
    if (!hasWin) {
      break;
    }
    runningStreak += 1;
    runningDate.setDate(runningDate.getDate() - 1);
  }

  // If there has been a large gap since the last win, reset the current streak.
  if (lastWinAt) {
    const daysSinceLastWin = differenceInCalendarDays(today, new Date(lastWinAt));
    if (daysSinceLastWin > runningStreak) {
      runningStreak = 0;
    }
  }

  current = runningStreak;

  return {
    current,
    longest,
    lastWinAt,
    lastRelapseAt,
  };
}

export function deriveUsualTriggerHour(logs: RelapseLog[]): string | null {
  const relapseLogs = logs.filter((log) => log.outcome === 'relapse');
  if (!relapseLogs.length) {
    return null;
  }
  const buckets = relapseLogs.reduce<Record<number, number>>((acc, log) => {
    const hour = new Date(log.timestamp).getHours();
    acc[hour] = (acc[hour] ?? 0) + 1;
    return acc;
  }, {});
  const [hour] = Object.entries(buckets).sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  const hourNumber = Number(hour);
  const meridiem = hourNumber >= 12 ? 'PM' : 'AM';
  const normalizedHour = hourNumber % 12 === 0 ? 12 : hourNumber % 12;
  return `${normalizedHour.toString().padStart(2, '0')}:00 ${meridiem}`;
}

export function deriveLongestDrySpell(logs: RelapseLog[]): number {
  const ordered = normalizeLogs(logs);
  let maxGap = 0;
  let lastRelapse: number | null = null;

  for (const entry of ordered) {
    if (entry.outcome === 'relapse') {
      if (lastRelapse !== null) {
        const diffDays = differenceInCalendarDays(new Date(entry.timestamp), new Date(lastRelapse));
        if (diffDays > maxGap) {
          maxGap = diffDays;
        }
      }
      lastRelapse = entry.timestamp;
    }
  }

  return maxGap;
}
