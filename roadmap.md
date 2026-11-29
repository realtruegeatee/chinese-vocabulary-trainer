# Hanzi Heft
## Pronunciation
- [x] Reuse a muted microphone connection across attempts and cards; regression tests and signed-in browser checks verify four captures with real grading, intervening read-aloud, next-card reuse and exit cleanup. Physical iPhone verification remains unavailable.
- [x] Repair device-compatible reading audio initialization and interruption recovery; eight regression tests pass, and signed-in whole-text, sentence and cached replay produce non-silent output at desktop and phone sizes. Physical-device playback remains unverified.
- [x] Add Mandarin playback for reading texts, vocabulary lists and practice; verified real vocabulary audio and replay.
## Resume tests
- [x] Save and restore grammar and vocabulary rounds, selection, answers, drawings and scores per account; verified real typed answers, handwriting, checked feedback and next grammar question after navigation and reload (43 tests pass).
## Larger practice rounds
- [x] Add harder grammar levels; verify a generated advanced exercise, feedback and next sentence with a signed-in account.
- [x] Add larger/custom word counts and quick multi-lesson selection; verify a real 100-word session and pagination tests above 1000 entries.
## Lesson grammar
- [x] Enforce existing-card vocabulary at every difficulty; rejection tests pass and five real generated sentences were validated, checked and completed through the signed-in UI.
- [x] Add lesson-based sentence-order exercises with answer checks and German explanations.
- [x] Test grammar answer rules and a real AI-generated exercise.
- [x] Verify the signed-in grammar lesson flow, including generation, checking and next sentence.
## Pinyin display
- [x] Correct inconsistent tone-mark lettering in online and offline practice; verify a tone-mark sample on a phone-sized screen (signed-in lesson verification unavailable without a session).
## Compound vocabulary
- [x] Select characters from the current and earlier numbered lessons of the same list.
- [x] Generate and review real Chinese words, then save for all four practice modes.
- [x] Test lesson and character restrictions and verify the signed-in flow.

## Installable offline website
- [x] Add install metadata, icons and preview-safe offline page caching.
- [x] Cache signed-in vocabulary by account and provide offline exercises.
- [x] Verify offline account isolation and exercise flow; AI features remain online-only.
- [ ] Verify installed cold-start without internet after publication (requires publishing the new version).

## Desktop
- [x] Add and verify a Windows package download on the website.
- [x] Create a secure desktop window for the published Hanzi Heft app.
- [x] Package and inspect a Windows x64 download.
- [x] Verify published start/login pages and document unavailable Windows launch/login testing.
## Premium (paused)
- [x] Premium monthly subscription (0.99 €) unlocking read-aloud; owner account free; checkout, webhook, status page and billing portal.
- [x] Create public terms, refund and privacy pages identifying the supplied legal seller and confirmed contact address; verified signed-out access on mobile and desktop and four routing tests.
- [x] Pause Premium purchases and promotions; make speech available to all signed-in accounts while retaining existing subscription management.
## Learning upgrades
- [x] HSK 1–3 starter decks with one-tap import (verified HSK 1 import of 150 words; German meanings are AI-translated).
- [x] Stroke-order animation and tracing guide in handwriting practice (verified in answer feedback and drawing hint).
- [x] Spaced repetition: due dates per card and "due today" practice (schedule tests; due-only selection verified).
- [x] Daily streak, daily goal and learning statistics (verified streak, daily count and goal change).
- [x] Pronunciation check via microphone recording with feedback (blind transcription; verified with synthetic speech, hum and beeps; real phone microphones unverified).
- [ ] Tongdao Neu (Bayern, ab 2020) lesson vocabulary: not bundled (copyrighted, no reliable source); waits on the user importing their own book pages via upload.
