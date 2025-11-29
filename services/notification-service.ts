import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Nudge } from './risk-service';

async function ensurePermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted || existing.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return true;
  }

  const request = await Notifications.requestPermissionsAsync();
  return request.granted || request.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function syncScheduledNudges(nudges: Nudge[]): Promise<void> {
  try {
    const permitted = await ensurePermissions();
    if (!permitted) {
      return;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const now = Date.now();
    const upcoming = nudges.filter((nudge) => nudge.scheduledAt > now);

    await Promise.all(
      upcoming.map((nudge) =>
        Notifications.scheduleNotificationAsync({
          content: {
            title: 'Reboot check-in',
            body: nudge.message,
            sound: 'default',
          },
          trigger: new Date(nudge.scheduledAt),
        })
      )
    );
  } catch (error) {
    console.warn('[notifications] Failed to sync nudges', error);
  }
}

export async function deliverImmediateWarning(title: string, body?: string): Promise<void> {
  try {
    const permitted = await ensurePermissions();
    if (!permitted) {
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body: body ?? 'Guard rails activated. Take a grounding breath.',
        sound: 'default',
      },
      trigger: null,
    });
  } catch (error) {
    console.warn('[notifications] Failed to deliver guard warning', error);
  }
}
