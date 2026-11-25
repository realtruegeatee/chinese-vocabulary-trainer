import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { speechErrorMessage, speechInputSchema } from "@/lib/speech";

export const Route = createFileRoute("/api/speech")({
  server: { handlers: { POST: async ({ request }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return Response.json({ message: "Bitte anmelden, um die Aussprache zu hören." }, { status: 401 });
    if (!url || !key) return Response.json({ message: "Sprachausgabe ist nicht konfiguriert." }, { status: 503 });
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: {
      headers: { Authorization: `Bearer ${token}` },
    } });
    const { data, error } = await client.auth.getClaims(token);
    if (error || !data?.claims.sub) return Response.json({ message: "Bitte erneut anmelden." }, { status: 401 });
    const body: unknown = await request.json().catch(() => null);
    const input = speechInputSchema.safeParse(body);
    const env = body && typeof body === "object" && "environment" in body && body.environment === "sandbox" ? "sandbox" : "live";
    const premium = await client.rpc("has_premium", { check_env: env });
    if (premium.error) return Response.json({ message: "Premium-Status konnte nicht geprüft werden." }, { status: 503 });
    if (premium.data !== true) return Response.json({ code: "premium_required", message: "Vorlesen ist eine Premium-Funktion." }, { status: 402 });
    if (!input.success) return Response.json({ message: "Bitte einen gültigen chinesischen Text vorlesen lassen." }, { status: 400 });
    const { requestSpeech, SPEECH_MODEL } = await import("@/lib/speech.server");
    // Privileged service state only: no learner data is read with this client.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const block = await supabaseAdmin.from("speech_gateway_blocks").select("status,message").eq("model", SPEECH_MODEL).maybeSingle();
    if (block.error) return Response.json({ message: "Sprachausgabe ist momentan nicht verfügbar." }, { status: 503 });
    if (block.data) return Response.json({ message: block.data.message }, { status: block.data.status });
    try {
      const upstream = await requestSpeech(input.data.text);
      if (upstream.status === 402 || upstream.status === 403) {
        const payload: unknown = await upstream.clone().json().catch(() => null);
        const message = speechErrorMessage(payload);
        const { error: saveError } = await supabaseAdmin.from("speech_gateway_blocks").upsert({ model: SPEECH_MODEL, status: upstream.status, message });
        if (saveError) console.error("Could not persist speech service block", saveError.code);
      }
      return new Response(upstream.body, { status: upstream.status, headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "private, no-store",
        ...(upstream.headers.get("Retry-After") ? { "Retry-After": upstream.headers.get("Retry-After") ?? "" } : {}),
      } });
    } catch {
      return Response.json({ message: "Die Sprachausgabe ist momentan nicht erreichbar." }, { status: 502 });
    }
  } } },
});