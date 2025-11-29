# Re:Boot (Mumbai Hacks edition)

Faith-centered relapse prevention companion spanning mobile, Chrome extension, and landing page. This Expo app now supports Supabase cloud sync, a multi-step onboarding intake, streak analytics, and adaptive interventions.

## Quick start

```bash
npm install
npx expo start
```

Use Expo Go or an emulator from the QR/terminal menu.

## Environment configuration

Create a `.env` (or configure your CI secrets) with your Supabase project credentials:

```bash
EXPO_PUBLIC_SUPABASE_URL="https://your-project-id.supabase.co"
EXPO_PUBLIC_SUPABASE_ANON_KEY="supabase_anon_key"
EXPO_PUBLIC_OPENAI_API_KEY="openai_sk"
```

The `EXPO_PUBLIC_` prefix keeps values available to the client bundle. Never commit production keys without secret rotation discipline. OpenAI requests use the standard OpenAI Responses API, so supply a regular OpenAI key.

## Supabase schema

Run this SQL in your Supabase project once:

```sql
create table if not exists public.user_states (
   user_id uuid primary key,
   state jsonb not null,
   updated_at timestamptz not null default timezone('utc', now())
);

alter table public.user_states enable row level security;

create policy "user can manage own state"
   on public.user_states
   for all
   using (auth.uid()::text = user_id::text)
   with check (auth.uid()::text = user_id::text);
```

During the hackathon we authenticate anonymously by device id, so you can loosen the policy to `using (true)` until auth wiring lands. The provider syncs the entire local state JSON to this table.

## Key flows implemented

- **Personalized onboarding**: seven-step questionnaire capturing motivations, triggers, support tone, accountability contact, goals, and optional health disclosures; persisted locally and synced to Supabase.
- **Daily recovery hub**: home tab surfaces streak management, surrender ritual, scripture encouragement, risk analytics, and immediate grounding entry points.
- **Adaptive interventions**: risk snapshot, breathing reset, and trigger button feed the upcoming AI-guided coach agent.
- **Accountability scaffolding**: contact info captured during onboarding, settings exposes blocked site list, and emergency flow shortcuts into triggered support.
- **Remote sync**: device-scoped Supabase row keeps state portable across sessions/devices; migrations handle legacy stores.
- **Passwordless auth**: users enter an email to receive a Supabase magic link, or opt into guest mode for offline-only testing.

## Authentication flow

1. Launch the app to see the Re:Boot sign-in card.
2. Enter an email to trigger a Supabase magic link. The link redirects to `reboot://auth` (Expo linking handles this in dev).
3. Alternatively, tap **Continue as guest** to stay offline — profile data persists locally under a guest scope but does not sync to Supabase.
4. Use the settings screen (soon) to sign out and switch accounts once more flows land.

> Supabase setup: add `reboot://auth` to **Authentication → URL Configuration → Redirect URLs** so magic links open the Expo client.

## Project scripts

```bash
npm run lint          # Expo lint rules
npm run reset-project # Return to a blank starter shell
```

## Next steps

- Connect Chrome extension and web admin to the same Supabase table or dedicated views via MCP.
- Layer authenticated Supabase users and RLS-hardening once auth UX is defined.
- Expand the journal tab to post gratitude entries and feed adaptive risk nudges.

Happy shipping at Mumbai Hacks! 🏙️
