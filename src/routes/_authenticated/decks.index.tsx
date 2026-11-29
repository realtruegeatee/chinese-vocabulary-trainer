import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StudySummary } from "@/components/StudySummary";
import { StarterDecks } from "@/components/StarterDecks";

export const Route = createFileRoute("/_authenticated/decks/")({
  head: () => ({
    meta: [
      { title: "Meine Stapel – Hanzi Heft" },
      { name: "description", content: "Deine Vokabelstapel zum Chinesisch-Lernen." },
      { property: "og:title", content: "Meine Stapel – Hanzi Heft" },
      { property: "og:description", content: "Deine Vokabelstapel zum Chinesisch-Lernen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Decks,
});

function Decks() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["decks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("decks")
        .select("id, name, created_at, cards(count)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">Meine Stapel</h1>
        <Button variant="ghost" size="icon" onClick={signOut} aria-label="Abmelden">
          <LogOut />
        </Button>
      </header>
      <StudySummary />
      <Button asChild size="lg" className="mt-6 w-full">
        <Link to="/decks/new">
          <Plus /> Vokabeln hochladen
        </Link>
      </Button>
      <ul className="mt-6 space-y-3">
        <li><Button asChild variant="secondary" className="w-full"><Link to="/practice">Üben: Lektionen, Modus & Anzahl wählen</Link></Button></li>
        <li><Button asChild variant="secondary" className="w-full"><Link to="/offline">Offline lernen & App installieren</Link></Button></li>
        {isLoading && <li className="text-muted-foreground">Lädt…</li>}
        {data?.length === 0 && (
          <li className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
            Noch keine Stapel. Lade ein Foto oder PDF deiner Vokabeln hoch.
          </li>
        )}
        {data?.map((d) => (
          <li key={d.id}>
            <Link
              to="/decks/$id"
              params={{ id: d.id }}
              className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:border-primary"
            >
              <span className="font-medium">{d.name}</span>
              <span className="text-sm text-muted-foreground">{(d.cards as { count: number }[])[0]?.count ?? 0} Wörter</span>
            </Link>
          </li>
        ))}
      </ul>
      {data && <StarterDecks existingNames={data.map((d) => d.name)} />}
    </main>
  );
}
