import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePremium } from "@/hooks/use-premium";
import { getPaddleEnvironment } from "@/lib/paddle";
import { createBillingPortal } from "@/utils/payments.functions";
import { PolicyLinks } from "@/components/PolicyPage";

export const Route = createFileRoute("/_authenticated/premium")({
  head: () => ({ meta: [
    { title: "Abo-Verwaltung – Hanzi Heft" },
    { name: "description", content: "Verwalte bestehende Abos. Vorlesen ist derzeit ohne Abo verfügbar." },
    { property: "og:title", content: "Abo-Verwaltung – Hanzi Heft" },
    { property: "og:description", content: "Verwalte bestehende Abos. Vorlesen ist derzeit ohne Abo verfügbar." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PremiumPage,
});

function PremiumPage() {
  const premium = usePremium();
  const [busy, setBusy] = useState(false);
  const data = premium.data;
  const sub = data?.subscription;
  async function manage() {
    setBusy(true);
    try { window.open(await createBillingPortal({ data: { environment: getPaddleEnvironment() } }), "_blank", "noopener"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Verwaltung konnte nicht geöffnet werden."); }
    finally { setBusy(false); }
  }

  return <>
    <main className="mx-auto max-w-md px-6 py-10">
      <Link to="/decks" className="text-sm text-muted-foreground underline">← Meine Stapel</Link>
      <h1 className="mt-6 font-display text-4xl font-bold">Abo-Verwaltung</h1>
      <p className="mt-3 text-lg text-muted-foreground">Vorlesen ist derzeit für alle angemeldeten Nutzer kostenlos verfügbar. Neue Abos werden nicht angeboten.</p>
      {premium.isLoading ? <Loader2 className="mt-4 animate-spin" /> : sub && <div className="mt-6 space-y-3">
        <p className="text-sm text-muted-foreground">Ein bestehendes Abo wird dadurch nicht automatisch gekündigt.</p>
        <Button variant="outline" className="w-full" disabled={busy} onClick={manage}>{busy && <Loader2 className="animate-spin" />}Abo verwalten oder kündigen</Button>
      </div>}
      <div className="mt-4"><PolicyLinks /></div>
    </main>
  </>;
}
