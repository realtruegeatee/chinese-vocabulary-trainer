import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Keyboard, Loader2, PenLine, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DrawPad } from '@/components/DrawPad';
import { InstallApp } from '@/components/InstallApp';
import { supabase } from '@/integrations/supabase/client';
import { cachedVocabulary, offlineAccountVocabulary, downloadVocabulary, type OfflineSnapshot } from '@/lib/offline';
import { MODES, type Mode } from '@/lib/modes';
import { checkGerman, checkPinyin } from '@/lib/answer';

export const Route = createFileRoute('/offline')({
  head: () => ({ meta: [
    { title: 'Offline lernen – Hanzi Heft' },
    { name: 'description', content: 'Gespeicherte Chinesisch-Vokabeln ohne Internet üben.' },
    { property: 'og:title', content: 'Offline lernen – Hanzi Heft' },
    { property: 'og:description', content: 'Deine gespeicherten Vokabeln offline üben.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Offline,
});

function Offline() {
  const [snapshot, setSnapshot] = useState<OfflineSnapshot | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [deckId, setDeckId] = useState('');
  const [mode, setMode] = useState<Mode>('hanzi-de');
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [typing, setTyping] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!navigator.onLine) {
        const saved = await offlineAccountVocabulary();
        if (active) { setSnapshot(saved ?? null); setBusy(false); }
        return;
      }
      const { data: { session } } = await supabase.auth.getSession();
      const saved = session ? await cachedVocabulary(session.user.id) : undefined;
      if (active) { setSnapshot(saved ?? null); setBusy(false); }
    };
    load().catch(() => { if (active) { setBusy(false); setError('Offline-Vokabeln konnten nicht geladen werden.'); } });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') { setSnapshot(null); setDeckId(''); }
      else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') void load();
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  const cards = snapshot?.cards.filter((card) => card.deck_id === deckId) ?? [];
  const card = cards[index % Math.max(1, cards.length)];
  async function download() {
    setBusy(true); setError('');
    try { setSnapshot(await downloadVocabulary()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Speichern fehlgeschlagen.'); }
    finally { setBusy(false); }
  }
  function reset() { setAnswer(''); setRevealed(false); setFeedback(''); }
  const drawingHanzi = mode === 'de-hanzi' || mode === 'pinyin-hanzi';
  const drawing = drawingHanzi || (mode === 'de-pinyin' && !typing);
  return <main className="mx-auto min-h-screen max-w-md px-5 py-8">
    <Link to="/decks" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="size-4" /> Meine Stapel</Link>
    <h1 className="mt-3 flex items-center gap-2 font-display text-3xl font-bold"><WifiOff /> Offline lernen</h1>
    {!deckId && <>
      <div className="mt-5"><InstallApp /></div>
      <Button className="mt-3 w-full" disabled={busy} onClick={download}>{busy ? <Loader2 className="animate-spin" /> : <Download />} Vokabeln offline speichern</Button>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {snapshot ? <>
        <p className="mt-3 text-sm text-muted-foreground">{snapshot.cards.length} Wörter gespeichert · {new Date(snapshot.savedAt).toLocaleDateString('de-DE')}</p>
        <ul className="mt-5 divide-y border-y">{snapshot.decks.map((deck) => <li key={deck.id}><Button variant="ghost" className="h-auto w-full justify-start whitespace-normal py-4 text-left" onClick={() => { setDeckId(deck.id); setIndex(0); reset(); }}>{deck.name}</Button></li>)}</ul>
      </> : !busy && <p className="mt-5 text-muted-foreground">Melde dich online an und speichere deine Vokabeln hier für später.</p>}
      <p className="mt-5 text-sm text-muted-foreground">Zeichnungen vergleichst du offline selbst mit der Lösung. KI-Prüfung, neue Wörter und Uploads benötigen Internet. Offline-Übungen verändern deinen Online-Lernstand nicht.</p>
    </>}
    {deckId && <>
      <Button variant="ghost" className="mt-3" onClick={() => setDeckId('')}><ArrowLeft /> Andere Lektion</Button>
      <select aria-label="Lernmodus" className="mt-3 w-full rounded-md border bg-background p-3" value={mode} onChange={(e) => { setMode(e.target.value as Mode); setIndex(0); setTyping(false); reset(); }}>
        {Object.entries(MODES).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
      </select>
      {card ? <>
        <p className="mt-3 text-sm text-muted-foreground">{index + 1} · {cards.length} Wörter</p>
        <div className={`my-8 text-center ${drawing ? 'drawing-no-select' : ''}`}>{mode === 'hanzi-de' ? <span className="font-han text-6xl">{card.hanzi}</span> : mode === 'pinyin-de' || mode === 'pinyin-hanzi' ? <span lang="zh-Latn" className="font-pinyin break-words text-3xl leading-relaxed">{card.pinyin.normalize('NFC')}</span> : <span className="font-display text-3xl">{card.german}</span>}</div>
        {!revealed && <>
          {mode === 'de-pinyin' && <div className="mb-3 flex justify-center">
            <Button variant="ghost" size="sm" onClick={() => setTyping(!typing)}>
              {typing ? <><PenLine /> Lieber schreiben</> : <><Keyboard /> Lieber tippen</>}
            </Button>
          </div>}
          {drawing ? <DrawPad key={`${index}-${mode}`} grid={drawingHanzi} /> : <Input aria-label="Antwort" placeholder={mode === 'de-pinyin' ? 'Pinyin' : 'Deutsche Bedeutung'} value={answer} onChange={(e) => setAnswer(e.target.value)} />}
          <Button className="mt-4 w-full" disabled={!drawing && !answer.trim()} onClick={() => {
            if (!drawing) {
              const verdict = mode === 'de-pinyin' ? checkPinyin(answer, card.pinyin) : checkGerman(answer, card.german);
              setFeedback(verdict === 'correct' ? 'Richtig!' : verdict === 'almost' ? 'Fast richtig' : 'Leider falsch');
            }
            setRevealed(true);
          }}>{drawing ? 'Lösung vergleichen' : 'Prüfen'}</Button>
        </>}
        {revealed && <div className="text-center">
          {feedback && <p role="status" className="font-medium">{feedback}</p>}
          <p className="mt-3 font-han text-6xl">{card.hanzi}</p><p lang="zh-Latn" className="font-pinyin mt-2 break-words leading-relaxed text-primary">{card.pinyin.normalize('NFC')}</p><p>{card.german}</p>
          <Button className="mt-5 w-full" onClick={() => { setIndex(index + 1); reset(); }}>Weiter</Button>
        </div>}
      </> : <p className="mt-5">Dieser Stapel ist leer.</p>}
    </>}
  </main>;
}