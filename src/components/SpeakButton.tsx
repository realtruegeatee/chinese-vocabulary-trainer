import { useState } from "react";
import { Loader2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { playMandarin } from "@/lib/speech-player";

export function SpeakButton({ text, label = "Aussprache anhören" }: { text: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  async function speak() {
    setBusy(true);
    try { await playMandarin(text); }
    catch (error) {
      toast.error(error instanceof Error ? error.message : "Die Aussprache konnte nicht geladen werden.");
    }
    finally { setBusy(false); }
  }
  return <>
    <TooltipProvider><Tooltip><TooltipTrigger asChild>
      <Button variant="outline" size="icon" className="relative shrink-0" disabled={busy || !text.trim()} onClick={speak}
        aria-label={busy ? "Aussprache wird abgespielt…" : label} aria-busy={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Volume2 />}
      </Button>
    </TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip></TooltipProvider>
  </>;
}
