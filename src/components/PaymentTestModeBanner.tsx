import { getPaddleEnvironment } from "@/lib/paddle";

export function PaymentTestModeBanner() {
  if (getPaddleEnvironment() !== "sandbox") return null;
  return (
    <div className="w-full border-b border-border bg-accent px-4 py-2 text-center text-sm text-accent-foreground">
      Zahlungen in der Vorschau sind im Testmodus – es wird kein echtes Geld abgebucht.{" "}
      <a href="https://docs.lovable.dev/features/payments#test-and-live-environments" target="_blank" rel="noopener noreferrer" className="font-medium underline">Mehr erfahren</a>
    </div>
  );
}
