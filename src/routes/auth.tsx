import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Anmelden – Hanzi Heft" },
      { name: "description", content: "Melde dich an, um deine Chinesisch-Vokabeln zu speichern." },
      { property: "og:title", content: "Anmelden – Hanzi Heft" },
      { property: "og:description", content: "Melde dich an, um deine Chinesisch-Vokabeln zu speichern." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/decks", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/decks", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("Anmeldung fehlgeschlagen: " + error.message);
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + "/decks" },
      });
      if (error) toast.error(error.message);
      else toast.success("Fast fertig! Bitte bestätige deine E-Mail.");
    }
    setBusy(false);
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (r.error) toast.error("Google-Anmeldung fehlgeschlagen");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="font-display text-3xl font-bold">{mode === "in" ? "Willkommen zurück" : "Konto erstellen"}</h1>
      <form onSubmit={submit} className="mt-8 space-y-3">
        <Input type="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input
          type="password"
          placeholder="Passwort"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" className="w-full" size="lg" disabled={busy}>
          {mode === "in" ? "Anmelden" : "Registrieren"}
        </Button>
      </form>
      <Button variant="outline" size="lg" className="mt-3 w-full" onClick={google}>
        Weiter mit Google
      </Button>
      <button
        className="mt-6 text-sm text-muted-foreground underline"
        onClick={() => setMode(mode === "in" ? "up" : "in")}
      >
        {mode === "in" ? "Noch kein Konto? Registrieren" : "Schon ein Konto? Anmelden"}
      </button>
    </main>
  );
}
