import { createOpenAI } from "@ai-sdk/openai";
import { Output, streamText, type ModelMessage } from "ai";
import type { z } from "zod";

// Zwei Betriebsarten:
//  - LLM_API_KEY gesetzt  -> eigener OpenAI-kompatibler Anbieter (Standard: NVIDIA build.nvidia.com)
//  - LLM_API_KEY fehlt    -> Lovable AI Gateway (Fallback, verbraucht Lovable-Credits)
// Der Zeichen-Check ("drawing") nutzt den eigenen Anbieter nur, wenn LLM_DRAWING_MODEL gesetzt ist:
// getestete NVIDIA-Bildmodelle haben falsche Zeichen als richtig bewertet.
const LOVABLE_BASE = "https://ai.gateway.lovable.dev/v1";
const LOVABLE_MODEL = "openai/gpt-6-astra";

const DEFAULT_BASE = "https://integrate.api.nvidia.com/v1";
const DEFAULT_TEXT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";
const DEFAULT_VISION_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b";

export type AiModelKind = "text" | "vision" | "drawing";

type Env = Record<string, string | undefined>;

/** Modell beim eigenen Anbieter, oder null = Lovable AI Gateway verwenden. */
export function customModelFor(kind: AiModelKind, env: Env): string | null {
  if (!env["LLM_API_KEY"]) return null;
  if (kind === "drawing") return env["LLM_DRAWING_MODEL"] || null;
  if (kind === "vision") return env["LLM_VISION_MODEL"] || DEFAULT_VISION_MODEL;
  return env["LLM_MODEL"] || DEFAULT_TEXT_MODEL;
}

function httpErrors(res: Response) {
  if (res.status === 402) throw new Error("Keine AI-Credits mehr verfügbar. Bitte Guthaben aufladen.");
  if (res.status === 429) throw new Error("Zu viele Anfragen – bitte kurz warten.");
}

export async function aiObject<T extends z.ZodTypeAny>(
  schema: T,
  instructions: string,
  messages: ModelMessage[],
  kind: AiModelKind = "text",
): Promise<z.infer<T>> {
  const model = customModelFor(kind, process.env);
  return model
    ? customObject(process.env["LLM_API_KEY"]!, model, schema, instructions, messages)
    : lovableObject(schema, instructions, messages);
}

async function customObject<T extends z.ZodTypeAny>(
  apiKey: string,
  model: string,
  schema: T,
  instructions: string,
  messages: ModelMessage[],
): Promise<z.infer<T>> {
  const baseURL = process.env["LLM_BASE_URL"] || DEFAULT_BASE;
  const provider = createOpenAI({
    baseURL,
    apiKey,
    fetch: async (input, init) => {
      const res = await fetch(input, init);
      httpErrors(res);
      return res;
    },
  });
  const result = streamText({
    model: provider.chat(model),
    instructions,
    messages,
    output: Output.object({ schema }),
    // Nicht jedes Modell am Anbieter kann json_schema; json_object + Schema im Prompt ist robuster.
    providerOptions: { openai: { structuredOutputs: false } },
  } as Parameters<typeof streamText>[0]);
  return (await result.output) as z.infer<T>;
}

async function lovableObject<T extends z.ZodTypeAny>(
  schema: T,
  instructions: string,
  messages: ModelMessage[],
): Promise<z.infer<T>> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI ist nicht konfiguriert.");
  let runId: string | undefined;
  const provider = createOpenAI({
    baseURL: LOVABLE_BASE,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: async (input, init) => {
      const headers = new Headers(init?.headers);
      if (runId) headers.set("X-Lovable-AIG-Run-ID", runId);
      const res = await fetch(input, { ...init, headers });
      runId ??= res.headers.get("X-Lovable-AIG-Run-ID") ?? undefined;
      httpErrors(res);
      return res;
    },
  });
  const result = streamText({
    model: provider.responses(LOVABLE_MODEL),
    instructions,
    messages,
    output: Output.object({ schema }),
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  } as Parameters<typeof streamText>[0]);
  return (await result.output) as z.infer<T>;
}
