import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { usePremium } from "@/hooks/use-premium";
import { getPaddleEnvironment, openPremiumCheckout } from "@/lib/paddle";
import { createBillingPortal } from "@/utils/payments.functions";
import { PolicyLinks } from "@/components/PolicyPage";

export const Route = createFileRoute("/_authenticated/premium")({
  validateSearch: z.object({ checkout: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Premium – Hanzi Heft" },
    { name: "description", content: "Schalte das Vorlesen chinesischer Texte für 0,99 € im Monat frei." },
    { property: "og:title", content: "Premium – Hanzi Heft" },
    { property: "og:description", content: "Schalte das Vorlesen chinesischer Texte für 0,99 € im Monat frei." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PremiumPage,
});

const fmt = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString("de-DE") : "");

function PremiumPage() {
  const { checkout } = Route.useSearch();
  const premium = usePremium({ poll: checkout === "success" });
  const [busy, setBusy] = useState(false);
  const data = premium.data;
  const sub = data?.subscription;
  const isOwner = data?.hasPremium && !(sub && ["active", "trialing", "past_due", "canceled"].includes(sub.status));

  async function buy() {
    if (!data?.user) return;
    setBusy(true);
    try { await openPremiumCheckout({ id: data.user.id, email: data.user.email }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Kasse konnte nicht geöffnet werden."); }
    finally { setBusy(false); }
  }
  async function manage() {
    setBusy(true);
    try { window.open(await createBillingPortal({ data: { environment: getPaddleEnvironment() } }), "_blank", "noopener"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Verwaltung konnte nicht geöffnet werden."); }
    finally { setBusy(false); }
  }

  return <>
    <PaymentTestModeBanner />
    <main className="mx-auto max-w-md px-6 py-10">
      <Link to="/decks" className="text-sm text-muted-foreground underline">← Meine Stapel</Link>
      <h1 className="mt-6 font-display text-4xl font-bold">Premium</h1>
      <p className="mt-3 text-lg text-muted-foreground">Höre jeden Lesetext, jeden Satz und jede Vokabel in klarem Hochchinesisch.</p>
      <ul className="mt-6 space-y-2">
        {["Ganze Texte und einzelne Sätze vorlesen", "Aussprache in Vokabellisten und beim Üben", "Jederzeit monatlich kündbar"].map((t) =>
          <li key={t} className="flex gap-2"><Check className="mt-0.5 size-5 text-primary" />{t}</li>)}
      </ul>
      <div className="mt-8 rounded-lg border-2 border-primary p-6">
        <p className="font-display text-3xl font-bold">0,99 € <span className="text-base font-normal text-muted-foreground">/ Monat</span></p>
        {premium.isLoading ? <Loader2 className="mt-4 animate-spin" /> :
          data?.hasPremium ? <div className="mt-4 space-y-3">
            <p className="font-medium text-primary">Premium ist aktiv.</p>
            {isOwner && <p className="text-sm text-muted-foreground">Dein Konto hat Premium dauerhaft kostenlos.</p>}
            {sub?.status === "past_due" && <p className="text-sm text-destructive">Die letzte Zahlung ist fehlgeschlagen. Bitte aktualisiere deine Zahlungsart.</p>}
            {sub && !isOwner && <p className="text-sm text-muted-foreground">
              {sub.cancel_at_period_end || sub.status === "canceled" ? `Gekündigt – Vorlesen bleibt bis ${fmt(sub.current_period_end)} freigeschaltet.` : `Verlängert sich am ${fmt(sub.current_period_end)}.`}
            </p>}
            {sub && !isOwner && <Button variant="outline" className="w-full" disabled={busy} onClick={manage}>Abo verwalten oder kündigen</Button>}
          </div> : checkout === "success" ? <p className="mt-4 flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" /> Zahlung erhalten – Premium wird freigeschaltet…</p>
          : <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={buy}>{busy ? <Loader2 className="animate-spin" /> : "Premium abonnieren"}</Button>}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Die Zahlung wird von unserem Zahlungspartner Paddle.com als Händler abgewickelt.</p>
      <div className="mt-4"><PolicyLinks /></div>
    </main>
  </>;
}
