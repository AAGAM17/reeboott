import OpenAI from 'openai';

import type { UserProfile } from '@/providers/AppDataProvider';
import type { RiskSnapshot } from '@/services/risk-service';

const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

if (__DEV__) {
  if (apiKey) {
    console.log(`[ai] OpenAI key detected (prefix: ${apiKey.slice(0, 6)}…)`);
  } else {
    console.warn('[ai] EXPO_PUBLIC_OPENAI_API_KEY missing. Adaptive AI features disabled.');
  }
}

const openai = apiKey
  ? new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true,
    })
  : null;

type PrayerResponse = {
  output_text?: string;
};

export async function generateAdaptivePrayer(input: {
  scripture: string;
  reference: string;
  riskSnapshot: RiskSnapshot;
  profile: UserProfile;
}): Promise<string | null> {
  if (!openai) {
    return null;
  }

  const { scripture, reference, riskSnapshot, profile } = input;
  const motivations = profile.motivations.length ? profile.motivations.join(', ') : 'pursuing lasting freedom';
  const trigger = profile.primaryTrigger ?? riskSnapshot.usualTriggerHour ?? 'subtle temptations';
  const tone = profile.supportPreference ?? 'gentle encouragement';
  const goal = profile.goalStatement ?? `${riskSnapshot.band.toLowerCase()} risk awareness`;

  const prompt = [
    'You are a compassionate Christian recovery coach helping someone stay free from pornography and digital triggers.',
    `Write a short prayer (max 90 words) inspired by this scripture: "${scripture}" (${reference}).`,
    `Reflect their motivations (${motivations}) and current risk band (${riskSnapshot.band}).`,
    `Acknowledge their primary trigger (${trigger}) and reaffirm their immediate goal (${goal}).`,
    `Answer in first person plural ("Lord, we...") with a ${tone.toLowerCase()} tone.`,
    'Close with a single-sentence declaration of hope. Avoid cliché language and keep it grounded and actionable.',
  ].join(' ');

  try {
    const response = await openai.responses.create({
      model: 'chatgpt-4o-latest',
      input: prompt,
      temperature: 0.7,
      max_output_tokens: 512,
    });

    const typed = response as PrayerResponse;
    const output = typed.output_text?.trim();
    return output && output.length > 0 ? output : extractFirstTextBlock(response);
  } catch (error) {
    console.warn('[ai] Failed to generate adaptive prayer', error);
    return null;
  }
}

function extractFirstTextBlock(response: unknown): string | null {
  if (!response || typeof response !== 'object') {
    return null;
  }

  const choices = (response as { output?: { content?: { text?: { value?: unknown } }[] }[] }).output;
  if (!choices || choices.length === 0) {
    return null;
  }

  for (const block of choices) {
    const content = block?.content;
    if (!content) {
      continue;
    }

    for (const segment of content) {
      const value = segment?.text?.value;
      if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
      }
    }
  }

  return null;
}
