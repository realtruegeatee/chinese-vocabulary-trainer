import 'fake-indexeddb/auto';
import { expect, it, vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { cachedVocabulary, clearOfflineVocabulary, saveVocabularySnapshot, offlineAccountVocabulary } from './offline';
it('only exposes the signed-in account snapshot and clears it on logout', async () => {
  await saveVocabularySnapshot({ userId: 'alice', savedAt: '2026-10-25', decks: [{ id: '1', name: 'Lektion 1' }], cards: [] });
  expect((await cachedVocabulary('alice'))?.decks[0]?.name).toBe('Lektion 1');
  expect(await cachedVocabulary('bob')).toBeUndefined();
  await saveVocabularySnapshot({ userId: 'bob', savedAt: '2026-10-25', decks: [], cards: [] });
  expect(await cachedVocabulary('alice')).toBeUndefined();
  expect((await offlineAccountVocabulary())?.userId).toBe('bob');
  await clearOfflineVocabulary();
  expect(await cachedVocabulary('bob')).toBeUndefined();
  expect(await offlineAccountVocabulary()).toBeUndefined();
});