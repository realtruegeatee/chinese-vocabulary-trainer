# Chinese Vocabulary Trainer

Make a Chinese learning app where you put your symbols that you have to learn as a pdf or picture and it makes two learning modes: one where you get the German word and you have to draw the symbol and one where you get the German word and have to draw the pinyin. And those two reversed

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://chinese-vocabulary-trainer.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0d22dca8-fa13-4c52-83d2-7091a2f9bb36).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Eigener KI-Anbieter statt Lovable-Credits

Alle KI-Aufrufe (außer Aussprache-Check, Vorlesen und standardmäßig dem Zeichen-Check) laufen über `src/lib/ai.server.ts`.
Ist `LLM_API_KEY` gesetzt, wird ein OpenAI-kompatibler Anbieter genutzt (Standard: NVIDIA build.nvidia.com).
Ist er nicht gesetzt, läuft alles wie bisher über das Lovable AI Gateway (Fallback).

1. Key bei build.nvidia.com erzeugen.
2. Lokal: `.env.local.example` nach `.env.local` kopieren und den Key eintragen.
3. Live-App: `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `LLM_VISION_MODEL` als Server-Secrets im Lovable-Projekt setzen (nicht als `VITE_`-Variable).
4. Foto-Import mit echten Listenfotos testen; bei schwachen Ergebnissen `LLM_VISION_MODEL` wechseln.
5. Der Zeichen-Check bleibt beim Lovable AI Gateway, außer `LLM_DRAWING_MODEL` ist gesetzt – getestete NVIDIA-Bildmodelle haben falsche Zeichen als richtig bewertet.

Hinweis: `.env` ist im Repo committet (nur öffentliche Supabase-Werte). Keine Keys dort eintragen.
