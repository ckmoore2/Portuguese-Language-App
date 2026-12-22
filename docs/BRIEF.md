# Brief

Curtis's requests first, then the specification he supplied (drafted with Google AI Mode). Where they differ, his requests win. Deviations are explained in `HANDOFF.md`.

## Curtis's requests
- Use the most reliable sources for translation between English and Portuguese (Portugal).
- Customize the games around activities for each learner's goals.
- Rotate games, facts and language training, with breaks between learning sessions.

### Sample game: Cascading Café
- **Mission type:** Utilizing a menu
- **Learning goal:** Become familiar with ordering from a menu through activities that engage the user visually, audibly and verbally.
- **Objective: identify menu items**
  - The user pronounces menu items selected by the app.
  - The user selects the menu items the app displays.
  - The user selects the menu items the app pronounces.
- **Objective: place an order**
  - The app displays an order in Portuguese; the user selects the items.
  - The app displays an order in English; the user says it in Portuguese.
  - The app announces an order in Portuguese; the user selects the items.

### Learning approach
Structured foundation, daily comprehensible input, early speaking.
1. **Foundation:** one structured anchor, high-frequency words and patterns over perfection, spaced recall.
2. **Comprehensible input:** content slightly above the learner's level, immersion habits, context before lookup.
3. **Output and feedback:** shadowing and self-recording, short journaling, regular corrections.
4. **Real-world immersion:** practice with local stakes; short daily sessions that rotate reading, listening, speaking and review.

### Technical notes supplied
- Hardcode `pt-PT` for audio; services given only `pt` may fall back to Brazilian Portuguese.
- Reuse the Cascading Café pattern for metro and CP tickets, pharmacy and health check-ins, and apartment tours.

---

## Specification
### Project Overview: Experience-Driven European Portuguese Relocation & Language Tutor

Build a full-stack, model-agnostic language learning web application designed specifically for Black Americans preparing to relocate to or explore Portugal. The app combines a structured linguistic foundation, daily comprehensible input, early speaking practice, and interactive mission-based games—all tailored to the specific region of Portugal the user selects.

### 1. Tech Stack & Strict Architectural Rules
- **Framework:** Next.js (App Router) with strict TypeScript.
- **Styling:** Tailwind CSS + shadcn/ui.
- **Database & Auth:** Supabase (PostgreSQL with `pgvector` enabled) + Drizzle ORM (or Prisma).
- **AI Abstraction Layer (CRITICAL):** Use the **Vercel AI SDK (`ai` + `@ai-sdk/anthropic`)** for all LLM interactions. NEVER import `@anthropic-ai/sdk` directly into UI components or business logic. Create a centralized `src/lib/ai/provider.ts` factory so switching between Claude, OpenAI, or Gemini requires changing only an environment variable (`AI_PROVIDER=anthropic`).
- **Embeddings:** Keep vector embeddings decoupled from the chat LLM in `src/lib/ai/embeddings.ts` (using `text-embedding-3-small` or Voyage AI) so chat models can be swapped without re-indexing the database.
- **Audio & Speech Stack (European Portuguese `pt-PT`):**
  - Create a provider-agnostic audio abstraction layer in `src/lib/audio/`.
  - **Text-to-Speech (TTS):** Configure Azure Cognitive Services (`pt-PT-RaquelNeural` or `pt-PT-DuarteNeural`) or ElevenLabs with explicit European Portuguese (`pt-PT`) voice models—NEVER Brazilian Portuguese (`pt-BR`).
  - **Speech-to-Text (STT) & Pronunciation Grading:** Integrate Whisper API (prompted for `pt-PT`) and/or Azure Pronunciation Assessment (`pt-PT` locale) to evaluate user spoken responses in games and tutoring sessions.

### 2. Linguistic & Cultural Localization Rules (CRITICAL)
- **Strict European Portuguese (`pt-PT`):** All translations, grammar rules, vocabulary, and audio MUST strictly adhere to standard European Portuguese (e.g., *pequeno-almoço* instead of *café da manhã*, *autocarro* instead of *ônibus*, *telemóvel* instead of *celular*, *casa de banho* instead of *banheiro*, proper clitic pronoun placement, and *tu* vs. *você* formal conventions). Use reliable European Portuguese linguistic sources (e.g., Priberam, Infopédia) as reference standards in prompts.
- **Regional Customization Engine:** During onboarding, users select a target region/city in Portugal (e.g., **Lisbon/Cascais, Porto/Northern Portugal, Setúbal/Costa Azul, Coimbra/Central, or Algarve/Faro**). This selection dynamically customizes:
  - Regional accents/slang awareness and local expressions.
  - Authentic local café/restaurant menus (e.g., *choco frito* in Setúbal, *francesinha* in Porto, *pastéis de Belém* in Lisbon).
  - Local transit systems, neighborhoods, attractions, cultural norms, and relocation/expat context relevant to a Black American moving to that specific area.

### 3. Core Product Mechanics & Learning Loop
The app avoids streak-gimmicks and structures learning into a **Guided Rotation Engine** that alternates between structured learning, interactive games, cultural/local facts, and scheduled cognitive rest breaks:

1. **Phase 1 Structured Anchor + Comprehensible Input:**
   - Teaches core sentence patterns, high-frequency `pt-PT` vocabulary, and pronunciation phonetics (vowel reduction, nasal diphthongs, European 's'/'r' sounds) before throwing users into unguided chat.
2. **Experience-Driven Adaptive Tutor:**
   - Learns *about* the user's relocation goals, neighborhood interests, and lifestyle.
   - Tracks real-time learning friction (words looked up, audio replayed multiple times, pronunciation misses, grammar errors) and adapts scaffolding/explanations accordingly.
3. **Goal-Based Multimodal Mini-Games (e.g., "Cascading Café"):**
   - Games must engage the user **visually, audibly, and verbally** around real relocation goals.
   - **Reference Game Blueprint — "Cascading Café" (Mission: Utilizing a Menu):**
     - *Objective 1 (Identify Menu Items):* (a) App highlights a local menu item -> user pronounces it verbally; (b) App displays text -> user selects matching visual/menu item; (c) App speaks item in `pt-PT` audio -> user selects item from menu.
     - *Objective 2 (Place an Order):* (a) App displays a full order in Portuguese -> user selects all items from menu; (b) App displays order in English -> user translates and pronounces it verbally in `pt-PT`; (c) App announces order verbally in `pt-PT` -> user selects items from menu.
4. **Paced Rotation & Rest Intervals:**
   - Session flow rotates automatically: `[Core Pattern Micro-Lesson] -> [Multimodal Game Mission] -> [Local Cultural/Relocation Fact] -> [Prompted Break / Decompression Timer]` to prevent cognitive overload.

### 4. Database Schema Requirements
Create migrations/schema for five core tables:
1. `users`: `id`, `native_language` (`en-US`), `target_dialect` (`pt-PT`), `selected_region` (lisbon | porto | setubal | coimbra | algarve), `cefr_level`, `relocation_timeline`, `created_at`.
2. `user_context`: `id`, `user_id`, `category` (relocation_goal, neighborhood_interest, lifestyle, scenario), `fact_text`, `embedding` (vector), `updated_at`.
3. `learning_events`: `id`, `user_id`, `event_type` (grammar_error, pronunciation_miss, audio_replay, lookup, breakthrough), `concept_tag`, `user_snippet`, `correction_or_note`, `created_at`.
4. `pedagogy_profile`: `user_id` (PK), `preferred_style` (rules | examples | comparisons), `scaffolding_level` (1-5), `active_weaknesses` (JSONB), `updated_at`.
5. `game_progress`: `id`, `user_id`, `mission_type` (e.g., `cascading_cafe`, `transit_ticket`, `apartment_viewing`), `region`, `objectives_completed` (JSONB), `accuracy_score`, `completed_at`.

### 5. Required Directory Structure
- `src/lib/ai/provider.ts` — Model router (`fastModel` for background tasks/grading, `tutorModel` for live dialogue & game generation).
- `src/lib/ai/prompts/` — Standalone `.ts` files enforcing `pt-PT` strictness, regional localization, and XML/Zod structured outputs.
- `src/lib/audio/tts.ts` & `src/lib/audio/stt.ts` — Provider-agnostic European Portuguese speech synthesis and pronunciation assessment.
- `src/lib/memory/synthesizer.ts` — Post-session analyzer extracting `user_context`, `learning_events`, and updating `pedagogy_profile`.
- `src/lib/memory/retriever.ts` — Queries Supabase (`pgvector` + recent friction events + selected region) to build the session's Tutor Briefing.
- `src/components/games/CascadingCafe.tsx` — Interactive multimodal game component supporting visual, audio playback, and microphone speech input.
- `src/app/api/chat/route.ts` — Streaming adaptive tutor endpoint.
- `src/app/api/audio/speak/route.ts` & `src/app/api/audio/transcribe/route.ts` — Server routes for `pt-PT` TTS and STT/pronunciation scoring.
- `src/app/api/session/synthesize/route.ts` — Post-session memory updater.

### 6. Execution Instructions
Start by:
1. Scaffolding the Next.js + TypeScript + Tailwind + shadcn/ui project and installing dependencies (`ai`, `@ai-sdk/anthropic`, `zod`, `drizzle-orm`, `@supabase/supabase-js`).
2. Creating the database schema (`schema.ts`) and model-agnostic `src/lib/ai/provider.ts` + `src/lib/audio/` wrappers.
3. Implementing the onboarding flow (Region Selector + Relocation Goals) and the **Session Rotation Engine**.
4. Building the **Cascading Café** multimodal mini-game with real `pt-PT` audio playback and microphone speech capture.
