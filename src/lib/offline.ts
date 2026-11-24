import { openDB, type DBSchema } from 'idb';
import { supabase } from '@/integrations/supabase/client';

export type OfflineCard = { id: string; deck_id: string; hanzi: string; pinyin: string; german: string };
export type OfflineSnapshot = { userId: string; savedAt: string; decks: { id: string; name: string }[]; cards: OfflineCard[] };
interface OfflineDB extends DBSchema {
  snapshots: { key: string; value: OfflineSnapshot };
}
const database = () => openDB<OfflineDB>('hanzi-heft-offline', 1, {
  upgrade(db) { db.createObjectStore('snapshots'); },
});

export async function cachedVocabulary(userId: string) {
  const db = await database();
  return db.get('snapshots', userId);
}

// Only one verified account is retained; this grants local study, never online access.
export async function offlineAccountVocabulary() {
  const db = await database();
  return (await db.getAll('snapshots'))[0];
}

export async function clearOfflineVocabulary() {
  const db = await database();
  await db.clear('snapshots');
}

export async function saveVocabularySnapshot(snapshot: OfflineSnapshot) {
  const db = await database();
  const tx = db.transaction('snapshots', 'readwrite');
  await tx.store.clear();
  await tx.store.put(snapshot, snapshot.userId);
  await tx.done;
}

export async function downloadVocabulary() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Bitte zuerst online anmelden.');
  const [decks, cards] = await Promise.all([
    supabase.from('decks').select('id, name'),
    supabase.from('cards').select('id, deck_id, hanzi, pinyin, german'),
  ]);
  if (decks.error || cards.error) throw new Error('Vokabeln konnten nicht offline gespeichert werden.');
  const snapshot: OfflineSnapshot = { userId: user.id, savedAt: new Date().toISOString(), decks: decks.data ?? [], cards: cards.data ?? [] };
  await saveVocabularySnapshot(snapshot);
  return snapshot;
}