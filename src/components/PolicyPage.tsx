import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PolicyLinks() {
  return <nav aria-label="Rechtliche Informationen" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
    <Button asChild variant="link" size="sm"><Link to="/terms">Nutzungsbedingungen</Link></Button>
    <Button asChild variant="link" size="sm"><Link to="/refund">Erstattungen</Link></Button>
    <Button asChild variant="link" size="sm"><Link to="/privacy">Datenschutz</Link></Button>
  </nav>;
}

export function PolicyContact() {
  return <a className="break-all text-primary underline" href="mailto:nico.patton09@gmail.com">nico.patton09@gmail.com</a>;
}

export function PolicySection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-3">
    <h2 className="font-display text-xl font-bold">{title}</h2>
    <div className="space-y-3 leading-relaxed text-muted-foreground">{children}</div>
  </section>;
}

export function PolicyPage({ title, children }: { title: string; children: ReactNode }) {
  return <main className="mx-auto max-w-3xl px-6 py-8 sm:py-12">
    <Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft />Hanzi Heft</Link></Button>
    <header className="mb-10 mt-6 border-b pb-6">
      <h1 className="break-words font-display text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">Stand: 25. November 2026 · Hanzi Heft</p>
    </header>
    <article className="space-y-8">{children}</article>
    <footer className="mt-12 border-t pt-6"><PolicyLinks /></footer>
  </main>;
}