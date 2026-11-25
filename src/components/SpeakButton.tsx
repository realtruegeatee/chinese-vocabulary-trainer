import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Lock, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { playMandarin, PremiumRequiredError } from "@/lib/speech-player";
import { usePremium } from "@/hooks/use-premium";

export function SpeakButton({ text, label = "Aussprache anhören" }: { text: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [upsell, setUpsell] = useState(false);
  const premium = usePremium();
  const locked = premium.data ? !premium.data.hasPremium : false;
  async function speak() {
    if (locked) { setUpsell(true); return; }
    setBusy(true);
    try { await playMandarin(text); }
    catch (error) {
      if (error instanceof PremiumRequiredError) { setUpsell(true); premium.refetch(); }
      else toast.error(error instanceof Error ? error.message : "Die Aussprache konnte nicht geladen werden.");
    }
    finally { setBusy(false); }
  }
  const tip = locked ? `${label} (Premium)` : label;
  return <>
    <TooltipProvider><Tooltip><TooltipTrigger asChild>
      <Button variant="outline" size="icon" className="relative shrink-0" disabled={busy || !text.trim()} onClick={speak}
        aria-label={busy ? "Aussprache wird abgespielt…" : tip} aria-busy={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Volume2 />}
        {locked && !busy && <Lock className="absolute -right-1 -top-1 size-3.5 rounded-full bg-background text-primary" />}
      </Button>
    </TooltipTrigger><TooltipContent>{tip}</TooltipContent></Tooltip></TooltipProvider>
    <Dialog open={upsell} onOpenChange={setUpsell}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vorlesen mit Premium</DialogTitle>
          <DialogDescription>Mit Premium hörst du alle Texte, Sätze und Vokabeln in klarem Hochchinesisch – für 0,99 € pro Monat, jederzeit kündbar.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setUpsell(false)}>Später</Button>
          <Button asChild><Link to="/premium">Premium ansehen</Link></Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
