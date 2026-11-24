import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function InstallApp() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [hint, setHint] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches);
    const before = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    const done = () => { setInstalled(true); setEvent(null); };
    window.addEventListener('beforeinstallprompt', before);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', before); window.removeEventListener('appinstalled', done); };
  }, []);
  if (installed) return null;
  return <div>
    <Button variant="secondary" className="w-full" onClick={async () => {
      if (!event) { setHint(!hint); return; }
      await event.prompt(); await event.userChoice; setEvent(null);
    }}><Download /> App installieren</Button>
    {hint && <p className="mt-2 text-sm text-muted-foreground">Auf der veröffentlichten Website: Browsermenü → „App installieren“; auf iPhone/iPad: Teilen → „Zum Home-Bildschirm“.</p>}
  </div>;
}