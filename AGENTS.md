<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Grammar rounds read selected decks under user RLS and pass their exact card vocabulary to generation and shared token validation; word-segmentation validation rejects unknown characters and new compounds while allowing groups of complete cards, and level-specific bounds and local order checking keep grammar separate from vocabulary progress.
- Pinyin practice prompts and solutions use the dedicated system-font token and NFC display normalization, not decorative heading fonts, to keep tone-mark glyphs consistent online and offline.
- PWA uses a preview-guarded registration wrapper and generated Workbox caching with `/offline` fallback; account-scoped IndexedDB snapshots power a public offline route without bypassing protected online-route guards, and logout clears snapshots. Offline self-check exercises do not write online progress.
- Compound-word generation reads eligible source decks under user RLS in `vocab.functions.ts`; `compound-words.ts` conservatively matches numbered lessons by book prefix and validates every generated character — unnumbered lists never borrow from unrelated decks.
- Desktop packaging lives in `electron/` and loads the published HTTPS app in a sandboxed Electron window — TanStack server functions stay hosted rather than being incorrectly bundled as a static offline app.
- The Windows package is served through a Lovable Assets ZIP pointer linked from the home page — keeps large binaries out of deployment bundles while preserving a same-origin download.
- Text/vision AI calls live in `src/lib/ai.server.ts` and authenticated `vocab.functions.ts`; speech streams through the authenticated `/api/speech` route with its own server-only helper — keeps keys private while preserving streaming audio.
- `aiObject` uses an OpenAI-compatible provider (default NVIDIA, chat completions without strict JSON schema) when the server secret `LLM_API_KEY` is set and falls back to the Lovable AI Gateway otherwise; callers pass `"vision"` for image/file input; drawing grading (`"drawing"`) uses the custom provider only when `LLM_DRAWING_MODEL` is set because tested NVIDIA vision models accepted wrong characters — lets the owner run text/vision AI on their own key while pronunciation and speech stay on the gateway.
- Mandarin pronunciation uses a shared streamed PCM player with account-scoped session replay caching; persisted service-only gateway blocks stop further synthesis after access/credit denials until an owner restores access and clears the block.
- Speech output opens at the device's native sample rate, unlocks during the click gesture, and uses a playback audio session where supported; PCM buffers remain 24 kHz so mobile output is resampled rather than rejected or muted.
- Answer checking for typed input is pure logic in `src/lib/answer.ts` with tests next to it — no AI cost for typed answers.
- User data (decks, cards, card_progress) is read and written directly from the browser client under RLS scoped to `user_id`.
- Practice sessions use `/practice` multi-deck selection and preset/custom counts passed as `decks`/`count` search params; the entry `$id` is not the selection, and paginated card loading plus an uncapped all-words sentinel avoids truncating larger rounds.
- Spreadsheet uploads (.numbers/.xlsx/.csv/.ods) are parsed in the browser with SheetJS and submitted sequentially as bounded text batches through `src/lib/sheet-import.ts`, repeating lesson/column headers — compact wide tables otherwise generate enough structured output to exceed server CPU limits.

- In-progress tests and practice selection use schema-validated, account-scoped local storage restored after hydration; grammar saves exact token order, vocabulary saves the queue, result and normalized drawing strokes, and logout clears saved tests. This preserves same-device rounds without replaying grading writes or leaking another account’s answers.
- Speech requires a verified signed-in account but no subscription; the retained billing page only manages existing subscriptions and never opens checkout while Premium is paused — preserves cancellation access without selling disabled plans.
- Seller policies use separate public content routes outside the authenticated layout and shared footer links — payment review and visitors must be able to read them without signing in.
- Review scheduling is pure logic in `src/lib/srs.ts` on `card_progress` fields; daily counts go through the `record_review` RPC — testable grading, atomic streak counts.
- Pronunciation: the model transcribes audio blind (never sees the target); `gradePronunciation` compares pinyin locally — stops it "hearing" the expected word in noise.
- Microphone capture is owned by the practice round, reuses a muted stream/context between attempts and cards, and releases on exit, completion or backgrounding; shared audio-session selection preserves capture during read-aloud — avoids repeated hardware acquisition on iOS without recording between attempts.
- HSK starter decks are static JSON in `public/starter/` copied into user-owned decks — no shared tables or RLS exceptions.
- Handwriting canvases and drawing-mode prompts use the shared `drawing-no-select` utility; canvas pointer starts and context menus suppress browser defaults — prevents iOS selection gestures without blocking typed-answer fields.
- Upload splitting (by lesson, one deck, fixed size) and lesson edits are pure logic in `src/lib/deck-split.ts` applied to the preview rows before saving; lessons are never stored on cards — keeps the schema unchanged and the split testable.
