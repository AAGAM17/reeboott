import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useAppData } from '@/hooks/use-app-data';
import { deriveLongestDrySpell } from '@/services/streak-service';

type DaySnapshot = {
  id: string;
  label: string;
  status: 'Win' | 'Relapse' | 'Rest';
};

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function JourneyScreen() {
  const { relapseLogs, surrenderLogs, streakSummary, riskSnapshot } = useAppData();

  const lastSevenDays = useMemo<DaySnapshot[]>(() => {
    const today = new Date();
    const snapshots: DaySnapshot[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = new Date(today);
      day.setHours(0, 0, 0, 0);
      day.setDate(today.getDate() - offset);
      const logsForDay = relapseLogs.filter((log) => sameDay(new Date(log.timestamp), day));
      const status = logsForDay.some((log) => log.outcome === 'relapse')
        ? 'Relapse'
        : logsForDay.some((log) => log.outcome === 'win')
        ? 'Win'
        : 'Rest';
      snapshots.push({ id: day.toISOString(), label: formatDayLabel(day), status });
    }
    return snapshots;
  }, [relapseLogs]);

  const longestDrySpell = useMemo(() => deriveLongestDrySpell(relapseLogs), [relapseLogs]);

  const surrenderCount = useMemo(() => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 6);
    weekAgo.setHours(0, 0, 0, 0);
    return surrenderLogs.filter((log) => new Date(log.timestamp).getTime() >= weekAgo.getTime()).length;
  }, [surrenderLogs]);

  return (
    <LinearGradient colors={['#051B33', '#0C2E4D', '#16456F']} style={styles.gradient}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <ThemedText type="subtitle" style={styles.heroSubtitle}>
              Faithful progress
            </ThemedText>
            <ThemedText type="title" style={styles.heroTitle}>
              Your journey at a glance
            </ThemedText>
            <ThemedText style={styles.heroCopy}>
              Small surrendered days stack up. Keep logging wins, surrendering honestly, and the trend will follow.
            </ThemedText>
          </View>

          <View style={styles.metricRow}>
            <View style={styles.metricCard}>
              <ThemedText type="defaultSemiBold" style={styles.metricLabel}>
                Current streak
              </ThemedText>
              <ThemedText style={styles.metricValue}>{streakSummary.current}</ThemedText>
              <ThemedText style={styles.metricHint}>{`Longest ever: ${streakSummary.longest} days`}</ThemedText>
            </View>
            <View style={styles.metricCard}>
              <ThemedText type="defaultSemiBold" style={styles.metricLabel}>
                Surrenders (7d)
              </ThemedText>
              <ThemedText style={styles.metricValue}>{surrenderCount}</ThemedText>
              <ThemedText style={styles.metricHint}>{riskSnapshot.moodTrend} mood trend</ThemedText>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="calendar" size={18} color="#9FBFF5" />
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Past 7 days
              </ThemedText>
            </View>
            <View style={styles.timelineRow}>
              {lastSevenDays.map((day) => (
                <View key={day.id} style={styles.timelineColumn}>
                  <View
                    style={[
                      styles.timelineDot,
                      day.status === 'Win' && styles.timelineDotWin,
                      day.status === 'Relapse' && styles.timelineDotRelapse,
                    ]}
                  />
                  <ThemedText style={styles.timelineLabel}>{day.label}</ThemedText>
                  <ThemedText style={styles.timelineStatus}>{day.status}</ThemedText>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="trophy" size={18} color="#71E0A7" />
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Milestones
              </ThemedText>
            </View>
            <View style={styles.cardList}>
              <View style={styles.milestoneCard}>
                <ThemedText type="defaultSemiBold" style={styles.milestoneTitle}>
                  Longest dry spell
                </ThemedText>
                <ThemedText style={styles.milestoneCopy}>You stayed clear {longestDrySpell} days between relapses.</ThemedText>
              </View>
              <View style={styles.milestoneCard}>
                <ThemedText type="defaultSemiBold" style={styles.milestoneTitle}>
                  Latest surrender
                </ThemedText>
                <ThemedText style={styles.milestoneCopy}>
                  {surrenderLogs.length
                    ? `Last surrender logged ${new Date(
                        surrenderLogs[surrenderLogs.length - 1].timestamp
                      ).toLocaleDateString()}. Keep the daily rhythm strong.`
                    : 'You have not logged a surrender yet. Tap the surrender card on Home to start the ritual.'}
                </ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.footerNote}>
            <Ionicons name="lock-closed" size={16} color="#9FC3FF" />
            <ThemedText style={styles.footerCopy}>
              These logs stay on your device. Exports and accountability sync are coming soon.
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 24,
    gap: 26,
    paddingBottom: 120,
  },
  hero: {
    gap: 12,
  },
  heroSubtitle: {
    color: '#9FBFF5',
  },
  heroTitle: {
    color: '#E1EFFF',
  },
  heroCopy: {
    color: 'rgba(225,239,255,0.75)',
    lineHeight: 22,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: 'rgba(6,31,56,0.7)',
    borderRadius: 22,
    padding: 20,
    gap: 8,
  },
  metricLabel: {
    color: 'rgba(225,239,255,0.75)',
  },
  metricValue: {
    color: '#E1EFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  metricHint: {
    color: 'rgba(225,239,255,0.6)',
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionTitle: {
    color: '#E1EFFF',
  },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(6,31,56,0.6)',
    borderRadius: 24,
    padding: 18,
  },
  timelineColumn: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(225,239,255,0.3)',
  },
  timelineDotWin: {
    backgroundColor: '#71E0A7',
  },
  timelineDotRelapse: {
    backgroundColor: '#FF6B6B',
  },
  timelineLabel: {
    color: '#9FBFF5',
  },
  timelineStatus: {
    color: 'rgba(225,239,255,0.7)',
    fontSize: 12,
  },
  cardList: {
    gap: 12,
  },
  milestoneCard: {
    backgroundColor: 'rgba(6,31,56,0.65)',
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  milestoneTitle: {
    color: '#E1EFFF',
  },
  milestoneCopy: {
    color: 'rgba(225,239,255,0.75)',
    lineHeight: 22,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(6,31,56,0.65)',
    borderRadius: 18,
    padding: 16,
  },
  footerCopy: {
    color: 'rgba(225,239,255,0.7)',
    lineHeight: 20,
    flex: 1,
  },
});
