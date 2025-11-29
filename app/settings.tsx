import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useAppData } from '@/hooks/use-app-data';
import { speakIfEnabled, stopVoice } from '@/services/voice-coach';

export const options = {
  headerShown: false,
};

export default function SettingsScreen() {
  const {
    settings,
    updateSettings,
    setReminderTime,
    addBlockedSite,
    removeBlockedSite,
    resetOnboarding,
  } = useAppData();

  const [reminderInput, setReminderInput] = useState(settings.reminderTime ?? '');
  const [blockedSiteInput, setBlockedSiteInput] = useState('');
  const [callLoading, setCallLoading] = useState(false);

  const toggleEncryption = async (value: boolean) => {
    await updateSettings({ encryptionEnabled: value });
    Alert.alert('Encryption updated', value ? 'Secure storage enabled.' : 'Secure storage disabled.');
  };

  const toggleBiometric = async (value: boolean) => {
    await updateSettings({ biometricEnabled: value });
  };

  const toggleVoiceCoach = async (value: boolean) => {
    await updateSettings({ voiceCoachEnabled: value });
    if (value) {
      speakIfEnabled(
        'Voice coach is on. I will speak quick prompts to keep you grounded in your plan.',
        true,
        { preamble: 'Voice coach' }
      );
    } else {
      stopVoice();
    }
  };

  const saveReminderTime = async () => {
    const trimmed = reminderInput.trim();
    await setReminderTime(trimmed.length ? trimmed : null);
    Alert.alert(
      'Reminder updated',
      trimmed.length ? `Daily focus reminder set for ${trimmed}.` : 'Daily reminder cleared.'
    );
  };

  const addBlockedSiteHandler = async () => {
    const candidate = blockedSiteInput.trim();
    if (!candidate) {
      return;
    }
    await addBlockedSite(candidate);
    setBlockedSiteInput('');
  };

  const removeBlockedSiteHandler = async (site: string) => {
    await removeBlockedSite(site);
  };

  const confirmResetOnboarding = () => {
    Alert.alert(
      'Replay onboarding?',
      'We will clear your personalization and show the onboarding walkthrough again so you can recalibrate your focus plan.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replay now',
          style: 'destructive',
          onPress: () => resetOnboarding(),
        },
      ]
    );
  };

  const supportHotlineUrl = process.env.EXPO_PUBLIC_SUPPORT_HOTLINE_URL;

  const initiateSupportCall = async () => {
    if (!supportHotlineUrl) {
      Alert.alert(
        'Hotline unavailable',
        'Add EXPO_PUBLIC_SUPPORT_HOTLINE_URL to your environment to enable the accountability hotline.'
      );
      return;
    }

    try {
      setCallLoading(true);
      const response = await fetch(supportHotlineUrl, { method: 'POST' });
      if (!response.ok) {
        throw new Error(`Hotline response ${response.status}`);
      }
      Alert.alert(
        'Support is on the way',
        'We pinged your accountability hotline. Keep your phone nearby in case they call back.'
      );
    } catch (error) {
      console.warn('[settings] Hotline trigger failed', error);
      Alert.alert(
        'Could not reach hotline',
        'Please try again shortly or reach out to your trusted contact directly.'
      );
    } finally {
      setCallLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#051B33', '#0C2E4D', '#16456F']} style={styles.gradient}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ThemedText style={styles.header}>Settings</ThemedText>

          <View style={styles.settingItem}>
            <ThemedText style={styles.settingLabel}>Enable Encryption</ThemedText>
            <Switch
              value={settings.encryptionEnabled}
              onValueChange={toggleEncryption}
              thumbColor={settings.encryptionEnabled ? '#0A84FF' : '#f4f3f4'}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
            />
          </View>

          <View style={styles.settingItem}>
            <ThemedText style={styles.settingLabel}>Use Biometric Unlock</ThemedText>
            <Switch
              value={settings.biometricEnabled}
              onValueChange={toggleBiometric}
              thumbColor={settings.biometricEnabled ? '#0A84FF' : '#f4f3f4'}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
            />
          </View>

          <View style={styles.settingItem}>
            <ThemedText style={styles.settingLabel}>Voice Coach</ThemedText>
            <Switch
              value={settings.voiceCoachEnabled}
              onValueChange={toggleVoiceCoach}
              thumbColor={settings.voiceCoachEnabled ? '#0A84FF' : '#f4f3f4'}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
            />
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Daily focus reminder</ThemedText>
            <ThemedText style={styles.sectionDescription}>
              Choose a time for a gentle nudge to pause and reset. Use 24-hour format (like 19:30).
            </ThemedText>
            <View style={styles.inputRow}>
              <Ionicons name="time-outline" size={20} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="19:30"
                placeholderTextColor="rgba(248,250,253,0.4)"
                value={reminderInput}
                onChangeText={setReminderInput}
                keyboardType="numbers-and-punctuation"
                autoCapitalize="none"
              />
            </View>
            <TouchableOpacity style={styles.primaryButton} onPress={saveReminderTime}>
              <ThemedText style={styles.primaryButtonText}>Save reminder</ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Block distractions</ThemedText>
            <ThemedText style={styles.sectionDescription}>
              Add sites that pull you off track. We keep them highlighted when the guard extension spots
              them.
            </ThemedText>
            <View style={styles.inputRow}>
              <Ionicons name="globe-outline" size={20} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="example.com"
                placeholderTextColor="rgba(248,250,253,0.4)"
                value={blockedSiteInput}
                onChangeText={setBlockedSiteInput}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            </View>
            <TouchableOpacity style={styles.secondaryButton} onPress={addBlockedSiteHandler}>
              <ThemedText style={styles.secondaryButtonText}>Add site</ThemedText>
            </TouchableOpacity>
            <View style={styles.blockedList}>
              {settings.blockedSites.length === 0 ? (
                <ThemedText style={styles.listEmpty}>No blocked sites yet.</ThemedText>
              ) : (
                settings.blockedSites.map((site) => (
                  <View key={site} style={styles.blockedItem}>
                    <ThemedText numberOfLines={1} style={styles.blockedLabel}>
                      {site}
                    </ThemedText>
                    <TouchableOpacity
                      accessibilityLabel={`Remove ${site}`}
                      onPress={() => removeBlockedSiteHandler(site)}
                      style={styles.removeButton}
                    >
                      <Ionicons name="close-circle" size={20} color="#F8FAFD" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Replay onboarding</ThemedText>
            <ThemedText style={styles.sectionDescription}>
              Want to refresh your motivation stack? Start the onboarding flow again to set new goals and
              update accountability details.
            </ThemedText>
            <TouchableOpacity style={styles.replayButton} onPress={confirmResetOnboarding}>
              <ThemedText style={styles.replayButtonText}>Start onboarding over</ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Accountability hotline</ThemedText>
            <ThemedText style={styles.sectionDescription}>
              Tap when you need backup. We POST to your configured hotline so a teammate can check in.
            </ThemedText>
            <TouchableOpacity
              style={[styles.primaryButton, callLoading && styles.primaryButtonDisabled]}
              onPress={initiateSupportCall}
              disabled={callLoading}
            >
              {callLoading ? (
                <ActivityIndicator color="#051B33" />
              ) : (
                <ThemedText style={styles.primaryButtonText}>Ping my support</ThemedText>
              )}
            </TouchableOpacity>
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
    paddingBottom: 60,
    gap: 20,
  },
  header: {
    fontSize: 24,
    fontWeight: '700',
    color: '#F8FAFD',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFD',
  },
  section: {
    backgroundColor: 'rgba(5,27,51,0.55)',
    borderRadius: 18,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFD',
    marginBottom: 6,
  },
  sectionDescription: {
    fontSize: 14,
    color: 'rgba(248,250,253,0.75)',
    lineHeight: 20,
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(4,20,40,0.75)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
  },
  inputIcon: {
    marginRight: 10,
    color: '#81b0ff',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#F8FAFD',
    padding: 0,
  },
  primaryButton: {
    backgroundColor: '#0A84FF',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#051B33',
  },
  secondaryButton: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(129,176,255,0.6)',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F8FAFD',
  },
  blockedList: {
    gap: 8,
  },
  blockedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(4,20,40,0.85)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  blockedLabel: {
    flex: 1,
    fontSize: 15,
    color: '#F8FAFD',
    marginRight: 12,
  },
  removeButton: {
    padding: 4,
  },
  listEmpty: {
    fontSize: 14,
    color: 'rgba(248,250,253,0.6)',
    fontStyle: 'italic',
  },
});
