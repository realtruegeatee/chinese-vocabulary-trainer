import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { InstallApp } from "@/components/InstallApp";
import { Download } from "lucide-react";
import windowsDownload from "@/assets/Hanzi-Heft-Windows-x64.zip.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hanzi Heft – Chinesisch-Vokabeln üben" },
      { name: "description", content: "Foto oder PDF hochladen, dann Schriftzeichen und Pinyin per Hand üben." },
      { property: "og:title", content: "Hanzi Heft – Chinesisch-Vokabeln üben" },
      { property: "og:description", content: "Foto oder PDF hochladen, dann Schriftzeichen und Pinyin per Hand üben." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-6 py-10">
      <div className="pt-8">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Hanzi Heft</p>
        <div className="tian-grid my-8 flex aspect-square w-40 items-center justify-center rounded-lg border-2 border-primary">
          <span className="font-han text-8xl text-foreground">学</span>
        </div>
        <h1 className="font-display text-4xl font-bold leading-tight text-foreground">
          Deine Vokabelliste. Dein Pinsel.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Fotografiere deine Vokabeln oder lade ein PDF hoch. Dann schreibst du Zeichen und Pinyin per Hand – und
          bekommst sofort Feedback.
        </p>
      </div>
      <div className="space-y-3">
        <Button asChild variant="outline" size="lg" className="w-full">
          <a href={windowsDownload.url} download="Hanzi-Heft-Windows-x64.zip">
            <Download /> Windows-App herunterladen
          </a>
        </Button>
        <p className="text-sm text-muted-foreground">
          Windows 64 Bit · ZIP, 151 MB. Entpacken und „Hanzi Heft.exe“ starten.
          Internet erforderlich; unsigniert, daher kann Windows eine Warnung zeigen.
        </p>
        <InstallApp />
        <Button asChild size="lg" className="w-full text-base">
          <Link to="/decks">Loslegen</Link>
        </Button>
      </div>
    </main>
  );
}
