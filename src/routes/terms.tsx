import { createFileRoute } from "@tanstack/react-router";
import { PolicyContact, PolicyPage, PolicySection } from "@/components/PolicyPage";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [
    { title: "Nutzungsbedingungen – Hanzi Heft" },
    { name: "description", content: "Bedingungen von Nicolas Patton für die Nutzung von Hanzi Heft und das Premium-Abo." },
    { property: "og:title", content: "Nutzungsbedingungen – Hanzi Heft" },
    { property: "og:description", content: "Nutzung, Premium-Abonnement und Zahlungsbedingungen von Hanzi Heft." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Terms,
});

function Terms() {
  return <PolicyPage title="Nutzungsbedingungen">
    <PolicySection title="1. Anbieter und Zustimmung">
      <p>Hanzi Heft wird von Nicolas Patton angeboten. Hinsichtlich der Nutzung des Dienstes kommt dein Nutzungsverhältnis mit Nicolas Patton zustande. Kontakt: <PolicyContact />.</p>
      <p>Mit der Nutzung und fortgesetzten Nutzung von Hanzi Heft stimmst du diesen Bedingungen zu. Zwingende gesetzliche Verbraucherrechte bleiben unberührt. Minderjährige dürfen ein kostenpflichtiges Abo nur mit der erforderlichen Zustimmung ihrer gesetzlichen Vertretung abschließen.</p>
    </PolicySection>
    <PolicySection title="2. Dienst und Nutzerkonto">
      <p>Hanzi Heft unterstützt das Lernen chinesischer Vokabeln, Schriftzeichen und Pinyin sowie die Erstellung von Lerntexten und Grammatikübungen. Premium schaltet die Audio-Wiedergabe frei. Bewahre deine Zugangsdaten vertraulich auf und mache zutreffende Angaben.</p>
      <p>Du erhältst ein begrenztes, nicht ausschließliches und nicht übertragbares Nutzungsrecht für den jeweiligen Leistungsumfang. Ein ununterbrochener oder fehlerfreier Betrieb wird nicht garantiert; gesetzliche Gewährleistungsrechte bleiben bestehen.</p>
    </PolicySection>
    <PolicySection title="3. Premium, Zahlungen und Kündigung">
      <p>Premium kostet 0,99 € pro Monat und verlängert sich monatlich bis zur Kündigung. Der verbindliche Gesamtpreis einschließlich gegebenenfalls anfallender Steuern wird vor dem Kauf in der Kasse angezeigt. Über „Abo verwalten oder kündigen“ auf der Premium-Seite kannst du die Verlängerung beenden. Bereits bezahlter Zugang bleibt bis zum Ende des bezahlten Zeitraums bestehen.</p>
      <p>Unser Bestellprozess wird durch unseren Online-Wiederverkäufer Paddle.com durchgeführt. Paddle.com ist der Merchant of Record (Händler und Vertragspartner für den Kauf) für alle Bestellungen. Paddle übernimmt Kundenservice-Anfragen zum Kauf und wickelt Rückgaben und Erstattungen ab.</p>
      <p>Für Zahlung, Abrechnung, Steuern, Kündigungs- und Erstattungsabwicklung gelten ergänzend die <a className="text-primary underline" href="https://www.paddle.com/legal/checkout-buyer-terms">Paddle-Käuferbedingungen</a>. Unsere Erstattungsrichtlinie ist separat öffentlich abrufbar.</p>
    </PolicySection>
    <PolicySection title="4. Zulässige Nutzung und Missbrauch">
      <p>Nutze Hanzi Heft zum rechtmäßigen Lernen. Unzulässig sind rechtswidrige Inhalte oder Nutzung, Betrug, Spam, Verletzungen fremder Rechte, Schadsoftware, Angriffe, unbefugtes Ausforschen von Sicherheitslücken, Scraping und das Umgehen von Zugangs- oder Zahlungsbeschränkungen.</p>
      <p>Die KI-Funktionen dürfen nicht zur Erstellung illegaler Inhalte, täuschender Deepfakes, Hassrede oder Schadsoftware sowie nicht zur Umgehung von Schutzmaßnahmen („Jailbreaking“) eingesetzt werden.</p>
    </PolicySection>
    <PolicySection title="5. Inhalte, geistiges Eigentum und KI">
      <p>Die Rechte an der Software, Dokumentation und Gestaltung von Hanzi Heft verbleiben bei Nicolas Patton beziehungsweise den jeweiligen Rechteinhabern. Deine hochgeladenen Inhalte bleiben deine beziehungsweise die Rechte der ursprünglichen Rechteinhaber. Du erlaubst ihre Verarbeitung nur soweit dies für die Bereitstellung des Dienstes erforderlich ist.</p>
      <p>Du musst zur Verwendung deiner Eingaben berechtigt sein und bist für Eingaben und Verwendung der erzeugten Ergebnisse verantwortlich. Soweit rechtlich möglich, kannst du die für dich erzeugten Ergebnisse für deine Lernzwecke nutzen; Ausschließlichkeit oder urheberrechtlicher Schutz von KI-Ergebnissen werden nicht zugesichert. Rechte Dritter sind zu beachten.</p>
      <p>KI-generierte Übersetzungen, Lerntexte, Erklärungen und Aussprachen können falsch sein. Prüfe wichtige Inhalte selbst. Sie ersetzen keine regulierte fachliche, medizinische oder rechtliche Beratung und dürfen dafür nicht ohne fachliche Kontrolle eingesetzt werden.</p>
      <p>Rechteinhaber können Verletzungen mit einer Beschreibung und Nachweisen an <PolicyContact /> melden. Rechtsverletzende oder missbräuchliche Inhalte können entfernt oder eingeschränkt, Ausgaben gefiltert oder verweigert und bei wiederholten Verletzungen Konten gesperrt werden.</p>
    </PolicySection>
    <PolicySection title="6. Sperrung und Beendigung">
      <p>Der Zugang kann bei wesentlichem Vertragsverstoß, Nichtzahlung, Sicherheits- oder Betrugsrisiken sowie schweren oder wiederholten Richtlinienverstößen eingeschränkt oder beendet werden. Soweit möglich und angemessen, erfolgt vorher eine Benachrichtigung mit Gelegenheit zur Klärung. Gesetzliche Ansprüche bleiben unberührt.</p>
      <p>Für Fragen zum Konto, zur Beendigung oder Löschung deiner Daten wende dich an <PolicyContact />.</p>
    </PolicySection>
  </PolicyPage>;
}