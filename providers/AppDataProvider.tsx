import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { getDeviceId } from '@/services/device-id';
import { getAffirmationForDate, type Affirmation } from '@/services/focus-service';
import { appendGuardEvent, fetchRecentGuardEvents, subscribeToGuardEvents } from '@/services/guard-events';
import { deliverImmediateWarning, syncScheduledNudges } from '@/services/notification-service';
import {
  isBiometricEnabled,
  isEncryptionEnabled,
  setBiometricEnabled,
  setEncryptionEnabled,
} from '@/services/privacy-service';
import {
  computeRiskSnapshot,
  type GuardEvent,
  type MoodLog,
  type RiskSnapshot,
  type UrgeLog,
} from '@/services/risk-service';
import { loadState, saveState, STATE_VERSION, type PersistedState } from '@/services/storage';
import {
  computeStreakSummary,
  createRelapseLog,
  deriveUsualTriggerHour,
  setStreakToDays,
  type RelapseLog,
} from '@/services/streak-service';
import { speakIfEnabled } from '@/services/voice-coach';
import * as Linking from 'expo-linking';

import { getSupabaseClient } from '@/services/supabase-client';
import { fetchRemoteState, upsertRemoteState } from '@/services/supabase-sync';

export type AppSettings = {
  encryptionEnabled: boolean;
  biometricEnabled: boolean;
  reminderTime: string | null;
  blockedSites: string[];
  hasCompletedOnboarding: boolean;
  voiceCoachEnabled: boolean;
};

export type SurrenderLog = {
  id: string;
  timestamp: number;
  affirmationId: string;
};

export type UserProfile = {
  displayName: string | null;
  motivations: string[];
  primaryTrigger: string | null;
  supportPreference: string | null;
  accountabilityContact: string | null;
  goalStatement: string | null;
  healthDisclosures: string | null;
  createdAt: number;
  updatedAt: number;
};

export type AppState = {
  relapseLogs: RelapseLog[];
  moodLogs: MoodLog[];
  urgeLogs: UrgeLog[];
  surrenderLogs: SurrenderLog[];
  settings: AppSettings;
  profile: UserProfile;
};

export type StreakSummary = ReturnType<typeof computeStreakSummary>;

export type AppDataContextValue = {
  ready: boolean;
  authenticated: boolean;
  authBypassed: boolean;
  streakSummary: StreakSummary;
  riskSnapshot: RiskSnapshot;
  deviceId: string | null;
  guardEvents: GuardEvent[];
  logWin: (input: { note?: string }) => Promise<void>;
  adjustStreak: (input: { days: number; note?: string }) => Promise<void>;
  resetStreak: (input: { note?: string }) => Promise<void>;
  logSurrender: () => Promise<void>;
  surrenderedToday: boolean;
  dailyAffirmation: Affirmation;
  profile: UserProfile;
  refresh: () => Promise<void>;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  updateProfile: (partial: Partial<UserProfile>) => Promise<void>;
  addBlockedSite: (site: string) => Promise<void>;
  removeBlockedSite: (site: string) => Promise<void>;
  setReminderTime: (time: string | null) => Promise<void>;
  completeOnboarding: (profile?: Partial<UserProfile>) => Promise<void>;
  resetOnboarding: () => void;
  authenticate: (params: { identifier: string }) => Promise<void>;
  signOut: () => Promise<void>;
  skipAuthentication: () => void;
  relapseLogs: RelapseLog[];
  surrenderLogs: SurrenderLog[];
};

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

function uuid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function mergeProfile(base: UserProfile, updates?: Partial<UserProfile>): UserProfile {
  if (!updates) {
    return {
      ...base,
      createdAt: base.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
  }

  const has = (key: keyof UserProfile) => Object.prototype.hasOwnProperty.call(updates, key);

  return {
    displayName: has('displayName') ? (updates.displayName ?? null) : base.displayName,
    motivations: has('motivations') ? updates.motivations ?? [] : base.motivations,
    primaryTrigger: has('primaryTrigger') ? (updates.primaryTrigger ?? null) : base.primaryTrigger,
    supportPreference: has('supportPreference')
      ? (updates.supportPreference ?? null)
      : base.supportPreference,
    accountabilityContact: has('accountabilityContact')
      ? (updates.accountabilityContact ?? null)
      : base.accountabilityContact,
    goalStatement: has('goalStatement') ? (updates.goalStatement ?? null) : base.goalStatement,
    healthDisclosures: has('healthDisclosures')
      ? (updates.healthDisclosures ?? null)
      : base.healthDisclosures,
    createdAt: base.createdAt || Date.now(),
    updatedAt: Date.now(),
  };
}

function daysAgo(days: number): number {
  const date = new Date();
  date.setHours(10, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date.getTime();
}

function seedRelapseLogs(): RelapseLog[] {
  const seeds: RelapseLog[] = [];
  for (let i = 30; i >= 0; i -= 1) {
    const isRelapseDay = i % 11 === 0;
    if (isRelapseDay) {
      seeds.push({
        id: uuid(),
        timestamp: daysAgo(i) + 21 * 60 * 60 * 1000,
        outcome: 'relapse',
      });
    } else {
      seeds.push({
        id: uuid(),
        timestamp: daysAgo(i),
        outcome: 'win',
      });
    }
  }
  return seeds;
}

const MOODS: { mood: MoodLog['mood']; delta: number }[] = [
  { mood: 'steady', delta: 0 },
  { mood: 'anchored', delta: 1 },
  { mood: 'restless', delta: 2 },
  { mood: 'steady', delta: 3 },
  { mood: 'strained', delta: 4 },
  { mood: 'steady', delta: 5 },
  { mood: 'anchored', delta: 6 },
  { mood: 'triggered', delta: 7 },
];

function seedMoodLogs(): MoodLog[] {
  return MOODS.map((item, index) => ({
    id: uuid(),
    timestamp: daysAgo(MOODS.length - index) + item.delta * 60 * 60 * 1000,
    mood: item.mood,
  }));
}

function seedUrgeLogs(): UrgeLog[] {
  return [
    { id: uuid(), timestamp: daysAgo(1) + 22 * 60 * 60 * 1000, intensity: 4 },
    { id: uuid(), timestamp: daysAgo(4) + 23 * 60 * 60 * 1000, intensity: 3 },
  ];
}

function createDefaultProfile(): UserProfile {
  const now = Date.now();
  return {
    displayName: null,
    motivations: [],
    primaryTrigger: null,
    supportPreference: null,
    accountabilityContact: null,
    goalStatement: null,
    healthDisclosures: null,
    createdAt: now,
    updatedAt: now,
  };
}

function createDefaultState(): AppState {
  return {
    relapseLogs: seedRelapseLogs(),
    moodLogs: seedMoodLogs(),
    urgeLogs: seedUrgeLogs(),
    surrenderLogs: [],
    settings: {
      encryptionEnabled: false,
      biometricEnabled: false,
      reminderTime: null,
      blockedSites: [],
      hasCompletedOnboarding: false,
      voiceCoachEnabled: true,
    },
    profile: createDefaultProfile(),
  };
}

function applyPersistedState(base: AppState, persisted: PersistedState<AppState>): AppState {
  return {
    relapseLogs: persisted.relapseLogs ?? base.relapseLogs,
    moodLogs: persisted.moodLogs ?? base.moodLogs,
    urgeLogs: persisted.urgeLogs ?? base.urgeLogs,
    surrenderLogs: persisted.surrenderLogs ?? base.surrenderLogs,
    settings: persisted.settings
      ? {
          ...base.settings,
          ...persisted.settings,
          blockedSites: persisted.settings.blockedSites ?? base.settings.blockedSites,
          reminderTime: persisted.settings.reminderTime ?? base.settings.reminderTime,
          hasCompletedOnboarding:
            persisted.settings.hasCompletedOnboarding ?? base.settings.hasCompletedOnboarding,
          voiceCoachEnabled: persisted.settings.voiceCoachEnabled ?? base.settings.voiceCoachEnabled,
        }
      : base.settings,
    profile: persisted.profile
      ? {
          ...base.profile,
          ...persisted.profile,
          motivations: persisted.profile.motivations ?? base.profile.motivations,
          healthDisclosures: persisted.profile.healthDisclosures ?? base.profile.healthDisclosures,
          createdAt: persisted.profile.createdAt ?? base.profile.createdAt ?? Date.now(),
          updatedAt: persisted.profile.updatedAt ?? Date.now(),
        }
      : base.profile,
  };
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createDefaultState());
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const supabaseClient = getSupabaseClient();
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authBypassed, setAuthBypassed] = useState(!supabaseClient);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [guardEvents, setGuardEvents] = useState<GuardEvent[]>([]);
  const lastSyncedRef = useRef<string | null>(null);
  const lastGuardAlertRef = useRef<string | null>(null);
  const identityScope = authenticated && userId ? userId : authBypassed ? 'guest' : undefined;
  const voiceEnabled = state.settings.voiceCoachEnabled;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const id = await getDeviceId();
        if (!cancelled) {
          setDeviceId(id);
        }
      } catch (error) {
        console.warn('[guard] Failed to resolve device id', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const supabase = supabaseClient;
    if (!supabase) {
      return undefined;
    }

    const handleUrl = async (url: string | null) => {
      if (!url) {
        return;
      }
      try {
        const { data, error } = await supabase.auth.getSessionFromUrl({ storeSession: true, url });
        if (error) {
          console.warn('[auth] Failed to hydrate session from url', error);
          return;
        }
        const session = data.session;
        setUserId(session?.user?.id ?? null);
        setAuthenticated(Boolean(session?.user));
        if (session?.user) {
          setAuthBypassed(false);
        }
        setRemoteLoaded(false);
      } catch (error) {
        console.warn('[auth] Exception during deep-link session exchange', error);
      }
    };

    const subscription = Linking.addEventListener('url', ({ url }) => {
      void handleUrl(url);
    });

    void (async () => {
      const initialUrl = await Linking.getInitialURL();
      await handleUrl(initialUrl);
    })();

    return () => {
      subscription.remove();
    };
  }, [supabaseClient]);

  useEffect(() => {
    let cancelled = false;
    const supabase = supabaseClient;
    if (!supabase) {
      setAuthBypassed(true);
      setRemoteLoaded(true);
      return undefined;
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) {
        return;
      }
      setUserId(session?.user?.id ?? null);
      setAuthenticated(Boolean(session?.user));
      if (session?.user) {
        setAuthBypassed(false);
      }
      setRemoteLoaded(false);
    });

    void (async () => {
      try {
        const session = (await supabase.auth.getSession()).data.session;
        if (!cancelled) {
          setUserId(session?.user?.id ?? null);
          setAuthenticated(Boolean(session?.user));
          if (session?.user) {
            setAuthBypassed(false);
          }
        }
      } catch (error) {
        console.warn('[provider] Failed to resolve auth session', error);
      }
    })();

    return () => {
      cancelled = true;
      authListener?.subscription.unsubscribe();
    };
  }, [supabaseClient]);

  const hydrate = useCallback(async () => {
    try {
      const [persisted, biometricFlag, encryptionFlag] = await Promise.all([
        loadState<AppState>(identityScope),
        isBiometricEnabled(),
        isEncryptionEnabled(),
      ]);

      if (persisted) {
        setState((prev) => {
          const merged = applyPersistedState(prev, persisted);
          return {
            ...merged,
            settings: {
              ...merged.settings,
              biometricEnabled: biometricFlag,
              encryptionEnabled: encryptionFlag,
              reminderTime: merged.settings.reminderTime ?? null,
              blockedSites: merged.settings.blockedSites ?? [],
              hasCompletedOnboarding: merged.settings.hasCompletedOnboarding ?? false,
              voiceCoachEnabled: merged.settings.voiceCoachEnabled ?? true,
            },
            surrenderLogs: merged.surrenderLogs ?? [],
          };
        });
      } else {
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            biometricEnabled: biometricFlag,
            encryptionEnabled: encryptionFlag,
            reminderTime: prev.settings.reminderTime ?? null,
            blockedSites: prev.settings.blockedSites ?? [],
            hasCompletedOnboarding: prev.settings.hasCompletedOnboarding ?? false,
            voiceCoachEnabled: prev.settings.voiceCoachEnabled ?? true,
          },
          surrenderLogs: prev.surrenderLogs ?? [],
        }));
      }
    } catch (error) {
      console.warn('[provider] Failed to hydrate state', error);
    } finally {
      setReady(true);
    }
  }, [identityScope]);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    if (authBypassed) {
      if (!remoteLoaded) {
        setRemoteLoaded(true);
      }
      return;
    }

    if (remoteLoaded) {
      return;
    }

    const supabase = supabaseClient;
    if (!supabase) {
      setRemoteLoaded(true);
      return;
    }

    if (!userId) {
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const remote = await fetchRemoteState(userId);
        if (!cancelled && remote) {
          if (remote.state.version !== STATE_VERSION) {
            console.warn(
              `[provider] Remote state version ${remote.state.version} differs from ${STATE_VERSION}, attempting migration.`
            );
          }
          setState((prev) => applyPersistedState(prev, remote.state));
        }
      } catch (error) {
        console.warn('[provider] Failed to load remote state', error);
      } finally {
        if (!cancelled) {
          setRemoteLoaded(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, remoteLoaded, userId, authBypassed, supabaseClient]);

  const streakSummary = useMemo(() => computeStreakSummary(state.relapseLogs), [state.relapseLogs]);

  const riskSnapshot = useMemo(
    () =>
      computeRiskSnapshot({
        relapseLogs: state.relapseLogs,
        moodLogs: state.moodLogs,
        urgeLogs: state.urgeLogs,
        guardEvents,
      }),
    [state.relapseLogs, state.moodLogs, state.urgeLogs, guardEvents]
  );

  const dailyAffirmation = useMemo(() => getAffirmationForDate(new Date()), []);

  const surrenderedToday = useMemo(() => {
    const todayKey = new Date();
    todayKey.setHours(0, 0, 0, 0);
    return state.surrenderLogs.some((log) => {
      const candidate = new Date(log.timestamp);
      candidate.setHours(0, 0, 0, 0);
      return candidate.getTime() === todayKey.getTime();
    });
  }, [state.surrenderLogs]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    const payload: PersistedState<AppState> = {
      ...state,
      version: STATE_VERSION,
    };
    saveState(payload, {
      useSecure: state.settings.encryptionEnabled,
      scope: identityScope,
    });
  }, [state, ready, identityScope]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    setBiometricEnabled(state.settings.biometricEnabled);
    setEncryptionEnabled(state.settings.encryptionEnabled);
  }, [state.settings, ready]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    syncScheduledNudges(riskSnapshot.upcomingNudges);
  }, [riskSnapshot.upcomingNudges, ready]);

  useEffect(() => {
    if (!deviceId || !supabaseClient) {
      return;
    }

    let active = true;

    void (async () => {
      try {
        const existing = await fetchRecentGuardEvents(deviceId);
        if (active) {
          setGuardEvents(existing);
        }
      } catch (error) {
        console.warn('[guard] Failed to prime guard events', error);
      }
    })();

    const unsubscribe = subscribeToGuardEvents({
      deviceId,
      onEvent: (event) => {
        setGuardEvents((prev) => appendGuardEvent(prev, event));
        if (lastGuardAlertRef.current === event.id) {
          return;
        }
        lastGuardAlertRef.current = event.id;
        const hostname = event.hostname || 'a flagged site';
        if (ready) {
          Alert.alert('Guard rail triggered', `Don't break your streak. ${hostname} was blocked.`);
        }
        void deliverImmediateWarning('Guard rail triggered', `Stay free — ${hostname} was blocked.`);
        speakIfEnabled(
          `Guard rail triggered. ${hostname} was blocked. Take a deep breath and stay anchored in freedom.`,
          voiceEnabled,
          { preamble: 'Alert.' }
        );
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [deviceId, supabaseClient, ready, voiceEnabled]);

  useEffect(() => {
    if (!ready || !remoteLoaded || !userId || !supabaseClient || authBypassed) {
      return;
    }

    const payload = {
      ...state,
      version: STATE_VERSION,
    } as AppState & { version: number };

    const serialized = JSON.stringify(payload);
    if (lastSyncedRef.current === serialized) {
      return;
    }
    lastSyncedRef.current = serialized;

    void (async () => {
      try {
        await upsertRemoteState(userId, payload);
      } catch (error) {
        console.warn('[provider] Failed to sync state to Supabase', error);
        lastSyncedRef.current = null;
      }
    })();
  }, [state, ready, remoteLoaded, userId, authBypassed, supabaseClient]);

  const logWin = useCallback(async ({ note }: { note?: string }) => {
    setState((prev) => ({
      ...prev,
      relapseLogs: [...prev.relapseLogs, createRelapseLog('win', note)],
    }));
  }, []);

  const adjustStreak = useCallback(async ({ days, note }: { days: number; note?: string }) => {
    setState((prev) => ({
      ...prev,
      relapseLogs: setStreakToDays(prev.relapseLogs, days, note),
    }));
  }, []);

  const resetStreak = useCallback(async ({ note }: { note?: string }) => {
    setState((prev) => ({
      ...prev,
      relapseLogs: [...prev.relapseLogs, createRelapseLog('relapse', note)],
    }));
  }, []);

  const logSurrender = useCallback(async () => {
    setState((prev) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const alreadyLogged = prev.surrenderLogs.some((entry) => {
        const entryDate = new Date(entry.timestamp);
        entryDate.setHours(0, 0, 0, 0);
        return entryDate.getTime() === today.getTime();
      });
      if (alreadyLogged) {
        return prev;
      }
      return {
        ...prev,
        surrenderLogs: [
          ...prev.surrenderLogs,
          {
            id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
            timestamp: Date.now(),
            affirmationId: dailyAffirmation.id,
          },
        ],
      };
    });
  }, [dailyAffirmation.id]);

  const refresh = useCallback(async () => {
    await hydrate();
    setRemoteLoaded(false);
  }, [hydrate]);

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...partial,
          blockedSites: partial.blockedSites ?? prev.settings.blockedSites,
        },
      }));
    },
    []
  );

  const addBlockedSite = useCallback(async (site: string) => {
    const trimmed = site.trim();
    if (!trimmed) {
      return;
    }
    setState((prev) => {
      if (prev.settings.blockedSites.includes(trimmed)) {
        return prev;
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          blockedSites: [...prev.settings.blockedSites, trimmed],
        },
      };
    });
  }, []);

  const removeBlockedSite = useCallback(async (site: string) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        blockedSites: prev.settings.blockedSites.filter((entry) => entry !== site),
      },
    }));
  }, []);

  const setReminderTime = useCallback(async (time: string | null) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        reminderTime: time,
      },
    }));
  }, []);

  const updateProfile = useCallback(async (partial: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: mergeProfile(prev.profile, partial),
    }));
  }, []);

  const completeOnboarding = useCallback(async (profileInput?: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        hasCompletedOnboarding: true,
      },
      profile: mergeProfile(prev.profile, profileInput),
    }));
  }, []);

  const resetOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        hasCompletedOnboarding: false,
      },
      profile: createDefaultProfile(),
    }));
  }, []);

  const authenticate = useCallback(
    async ({ identifier }: { identifier: string }) => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error('Supabase not configured');
      }

      const trimmed = identifier.trim().toLowerCase();
      if (!trimmed) {
        throw new Error('Identifier required');
      }

      // For hackathon speed, attempt magic-link style login via email. If it fails, fallback to sign-up.
      const redirectTo = Linking.createURL('/auth');
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          emailRedirectTo: redirectTo,
          shouldCreateUser: true,
        },
      });
      if (signInError) {
        throw signInError;
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setState(() => createDefaultState());
    setRemoteLoaded(false);
    setAuthBypassed(false);
    setAuthenticated(false);
    setUserId(null);
    lastSyncedRef.current = null;
  }, []);

  const skipAuthentication = useCallback(() => {
    setAuthBypassed(true);
    setRemoteLoaded(true);
  }, []);

  const value: AppDataContextValue = {
    ready,
    authenticated,
    authBypassed,
    streakSummary,
    riskSnapshot,
    deviceId,
    guardEvents,
    logWin,
    adjustStreak,
    resetStreak,
    logSurrender,
    surrenderedToday,
    dailyAffirmation,
    profile: state.profile,
    refresh,
    settings: state.settings,
    updateSettings,
    updateProfile,
    addBlockedSite,
    removeBlockedSite,
    setReminderTime,
    completeOnboarding,
    resetOnboarding,
    authenticate,
    signOut,
    skipAuthentication,
    relapseLogs: state.relapseLogs,
    surrenderLogs: state.surrenderLogs,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppDataContext(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppDataContext must be used within AppDataProvider');
  }
  return ctx;
}

export function getTriggerHourSummary(logs: RelapseLog[]): string {
  return deriveUsualTriggerHour(logs) ?? 'Calibrating';
}
