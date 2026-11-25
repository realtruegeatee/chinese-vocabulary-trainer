import { createFileRoute } from "@tanstack/react-router";
import { PolicyContact, PolicyPage, PolicySection } from "@/components/PolicyPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [
    { title: "Datenschutzhinweise – Hanzi Heft" },
    { name: "description", content: "Wie Nicolas Patton personenbezogene Daten bei Hanzi Heft verarbeitet und welche Rechte du hast." },
    { property: "og:title", content: "Datenschutzhinweise – Hanzi Heft" },
    { property: "og:description", content: "Informationen zu Kontodaten, Lerninhalten, Zahlungen und Datenschutzrechten." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Privacy,
});

function Privacy() {
  return <PolicyPage title="Datenschutzhinweise">
    <PolicySection title="1. Verantwortlicher">
      <p>Nicolas Patton ist Verantwortlicher für die Verarbeitung personenbezogener Daten durch Hanzi Heft. Für Datenschutzfragen und die Ausübung deiner Rechte: <PolicyContact />.</p>
    </PolicySection>
    <PolicySection title="2. Daten, Zwecke und Rechtsgrundlagen">
      <p><strong>Kontodaten:</strong> E-Mail-Adresse, Nutzerkennung, Anmeldeinformationen und gegebenenfalls Name oder Profilangaben eines gewählten Anmeldedienstes werden zur Anmeldung und Kontoverwaltung verarbeitet. Passwörter werden nicht im Klartext gespeichert. Grundlage ist die Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO).</p>
      <p><strong>Lerndaten:</strong> Hochgeladene Bilder, Dokumente und Tabellen, Vokabelstapel, Lernfortschritt, Antworten und Zeichnungen werden verarbeitet, um Übungen bereitzustellen und fortzusetzen. Ausgewählte Inhalte werden zur Texterkennung, Übersetzung, Übungserstellung und Sprachausgabe an die eingesetzten KI-Dienste übermittelt. Grundlage ist die Vertragserfüllung. Lade keine unnötigen personenbezogenen oder sensiblen Angaben Dritter hoch.</p>
      <p><strong>Abonnementdaten:</strong> Kunden- und Abonnementkennungen, Tarif, Zahlungsstatus und Laufzeiten werden zur Freischaltung von Premium und Abo-Verwaltung verarbeitet (Vertragserfüllung; gesetzliche Pflichten nach Art. 6 Abs. 1 lit. c DSGVO, soweit anwendbar). Vollständige Kartendaten werden nicht in Hanzi Heft gespeichert.</p>
      <p><strong>Technische Daten:</strong> IP-Adresse, Browser- und Geräteinformationen, Zugriffszeiten, Nutzungs- und Fehlerprotokolle können für den Betrieb, die Fehlerbehebung und die Verhinderung von Missbrauch verarbeitet werden. Grundlage ist unser berechtigtes Interesse an einem sicheren, funktionsfähigen Dienst (Art. 6 Abs. 1 lit. f DSGVO).</p>
      <p><strong>Kontakt:</strong> Nachrichten und die darin enthaltenen Kontaktangaben verarbeiten wir zur Beantwortung von Anfragen, zur Vertragsdurchführung oder aufgrund unseres berechtigten Interesses an der Bearbeitung sonstiger Anfragen. Soweit eine Verarbeitung auf Einwilligung beruht (Art. 6 Abs. 1 lit. a DSGVO), kannst du diese jederzeit für die Zukunft widerrufen.</p>
    </PolicySection>
    <PolicySection title="3. Empfänger und KI-Verarbeitung">
      <p>Für Hosting, Kontoverwaltung, Datenspeicherung, technische Diagnosen und KI-Verarbeitung setzen wir Lovable Cloud und damit verbundene technische Dienstleister ein. Die für eine angeforderte Funktion erforderlichen Inhalte können an deren KI-Anbieter weitergegeben werden. Bei einer externen Anmeldung verarbeitet auch der von dir gewählte Anmeldedienst die dafür erforderlichen Daten.</p>
      <p>Paddle erhält als Merchant of Record die für Verkauf, Zahlungsabwicklung, Abo-Verwaltung, Steuern und Rechnungsstellung erforderlichen Daten und verarbeitet diese für eigene gesetzliche und vertragliche Zwecke. Näheres erläutert <a className="text-primary underline" href="https://www.paddle.com/legal/privacy">Paddles Datenschutzerklärung</a>.</p>
      <p>Soweit erforderlich können Daten an berufliche Berater, etwa für Recht oder Buchhaltung, sowie an Behörden bei gesetzlichen Verpflichtungen weitergegeben werden.</p>
    </PolicySection>
    <PolicySection title="4. Internationale Übermittlungen">
      <p>Dienstleister können Daten außerhalb der EU beziehungsweise des EWR oder des Vereinigten Königreichs verarbeiten. Soweit die DSGVO beziehungsweise entsprechende britische Vorgaben gelten, dürfen solche Übermittlungen nur mit geeigneten Garantien erfolgen, etwa einem Angemessenheitsbeschluss oder EU-Standardvertragsklauseln einschließlich gegebenenfalls erforderlicher ergänzender Maßnahmen und britischer Ergänzungen. Informationen zu den im Einzelfall eingesetzten Garantien erhältst du auf Anfrage.</p>
    </PolicySection>
    <PolicySection title="5. Speicherdauer und Löschung">
      <p>Kontodaten, Vokabeln und Lernfortschritt werden gespeichert, solange dein Konto besteht und sie für den Dienst benötigt werden. Löschanfragen bearbeiten wir über die Kontaktadresse. Danach werden Daten gelöscht oder anonymisiert, soweit keine gesetzlichen Aufbewahrungspflichten, offenen Ansprüche oder notwendigen Sicherheitsgründe entgegenstehen.</p>
      <p>Kontakt- und technische Daten werden nur so lange aufbewahrt, wie es für die Bearbeitung, den Betrieb oder die Sicherheit erforderlich ist. Abrechnungsunterlagen können gesetzlichen Aufbewahrungsfristen unterliegen. Sicherungskopien werden im Rahmen der regulären Sicherungszyklen überschrieben.</p>
    </PolicySection>
    <PolicySection title="6. Deine Rechte">
      <p>Soweit die DSGVO gilt, hast du Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen. Einwilligungen kannst du mit Wirkung für die Zukunft widerrufen. Du darfst dich bei einer zuständigen Datenschutzaufsichtsbehörde beschweren, insbesondere an deinem Wohnort.</p>
      <p>Schreibe zur Ausübung deiner Rechte an <PolicyContact />. Wir antworten grundsätzlich innerhalb eines Monats; bei gesetzlich zulässiger Verlängerung informieren wir dich über Gründe und Frist. Für den Schutz deiner Daten kann eine angemessene Identitätsprüfung erforderlich sein. Zusätzlich gelten die Datenschutzrechte deines Landes, soweit anwendbar.</p>
    </PolicySection>
    <PolicySection title="7. Sicherheit">
      <p>Wir setzen angemessene technische und organisatorische Schutzmaßnahmen ein, insbesondere verschlüsselte Datenübertragung, Anmeldung und kontobezogene Zugriffsbeschränkungen. Ein vollständiger Schutz vor sämtlichen Risiken kann nicht garantiert werden. Halte deine Geräte und Zugangsdaten geschützt.</p>
    </PolicySection>
    <PolicySection title="8. Cookies und Speicherung auf deinem Gerät">
      <p>Die App verwendet notwendige Sitzungs- und lokale Speichermechanismen für Anmeldung, laufende Tests, Übungsauswahl, Offline-Vokabeln und zwischengespeicherte Audio-Wiedergabe. Dazu gehören Browser-Speicher und bei installierter App ein Offline-Cache. Kontobezogene Übungs- und Vokabelspeicher werden beim Abmelden gelöscht. Andere App-Dateien können im Browser-Cache verbleiben.</p>
      <p>Hanzi Heft setzt selbst keine optionalen Marketing-Cookies ein. Zahlungs- und Anmeldedienste können eigene notwendige Speichermechanismen verwenden. Optionale Analyse- oder Marketing-Cookies dürfen, soweit gesetzlich erforderlich, nur nach Einwilligung eingesetzt werden. Du kannst Cookies und Website-Daten in deinen Browsereinstellungen entfernen oder blockieren; Anmeldung und Offline-Funktionen können dadurch eingeschränkt sein.</p>
    </PolicySection>
  </PolicyPage>;
}