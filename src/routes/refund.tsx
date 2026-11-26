import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyContact, PolicyPage, PolicySection } from "@/components/PolicyPage";

export const Route = createFileRoute("/refund")({
  head: () => ({ meta: [
    { title: "Erstattungsrichtlinie – Hanzi Heft" },
    { name: "description", content: "30 Tage Geld-zurück für Hanzi Heft Premium: So beantragst du eine Erstattung." },
    { property: "og:title", content: "Erstattungsrichtlinie – Hanzi Heft" },
    { property: "og:description", content: "Erstattungsfrist, Antrag und Kündigung für Hanzi Heft Premium." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Refund,
});

function Refund() {
  return <PolicyPage title="Erstattungsrichtlinie">
    <PolicySection title="30 Tage Geld-zurück">
      <p>Für Hanzi Heft Premium von Nicolas Patton bieten wir eine 30-tägige Geld-zurück-Garantie. Wenn du mit deinem Kauf nicht zufrieden bist oder deine Meinung änderst, kannst du innerhalb von 30 Tagen ab dem Datum der jeweiligen Bestellung oder monatlichen Abbuchung eine vollständige Erstattung dieser Zahlung beantragen.</p>
      <p>Gesetzliche Widerrufs- und Gewährleistungsrechte bleiben unberührt.</p>
    </PolicySection>
    <PolicySection title="Erstattung beantragen">
      <p>Die Erstattung wird von unserem Händler und Zahlungspartner Paddle bearbeitet. Besuche <a className="text-primary underline" href="https://paddle.net">paddle.net</a> und gib die für den Kauf verwendete E-Mail-Adresse sowie, falls vorhanden, deine Bestell- oder Rechnungsnummer an. Alternativ kannst du uns unter <PolicyContact /> kontaktieren, damit wir dir bei der Anfrage helfen.</p>
      <p>Für die Abwicklung gelten ergänzend die <a className="text-primary underline" href="https://www.paddle.com/legal/refund-policy">Erstattungsbedingungen von Paddle</a>. Die Rückzahlung erfolgt gemäß Paddles Abwicklung; die Zeit bis zur Gutschrift hängt von der Zahlungsart ab.</p>
    </PolicySection>
    <PolicySection title="Abo kündigen">
      <p>Neue Abos werden derzeit nicht angeboten; Vorlesen ist ohne Abo verfügbar. Eine Kündigung eines bestehenden Abos beendet künftige Verlängerungen, ist aber kein Erstattungsantrag. Du kannst auf der <Link className="text-primary underline" to="/premium">Abo-Seite</Link> „Abo verwalten oder kündigen“ wählen. Die Freigabe des Vorlesens kündigt ein bestehendes Abo nicht automatisch.</p>
    </PolicySection>
  </PolicyPage>;
}