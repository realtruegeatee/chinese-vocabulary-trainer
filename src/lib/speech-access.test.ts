import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  claims: vi.fn(),
  rpc: vi.fn(),
  speech: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { getClaims: mocks.claims }, rpc: mocks.rpc }) }));
vi.mock("@/lib/speech.server", () => ({ SPEECH_MODEL: "test", requestSpeech: mocks.speech }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }),
} }));

import { Route } from "@/routes/api/speech";

describe("speech access while Premium is paused", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it("allows an authenticated account with no Premium subscription to synthesize audio", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test-key");
    mocks.claims.mockResolvedValue({ data: { claims: { sub: "free-user" } }, error: null });
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    mocks.speech.mockResolvedValue(new Response("audio", { status: 200 }));
    const handler = Route.options.server?.handlers;
    if (!handler || typeof handler === "function" || typeof handler.POST !== "function") throw new Error("Missing speech handler");
    const response = await handler.POST({ request: new Request("https://example.invalid/api/speech", {
      method: "POST", headers: { Authorization: "Bearer test-token", "Content-Type": "application/json" }, body: JSON.stringify({ text: "你好" }),
    }) } as Parameters<typeof handler.POST>[0]);
    if (!(response instanceof Response)) throw new Error("Expected speech response");
    expect(response.status).toBe(200);
    expect(mocks.speech).toHaveBeenCalledWith("你好");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("still rejects requests without a signed-in account", async () => {
    const handler = Route.options.server?.handlers;
    if (!handler || typeof handler === "function" || typeof handler.POST !== "function") throw new Error("Missing speech handler");
    const response = await handler.POST({ request: new Request("https://example.invalid/api/speech", { method: "POST" }) } as Parameters<typeof handler.POST>[0]);
    if (!(response instanceof Response)) throw new Error("Expected authentication response");
    expect(response.status).toBe(401);
    expect(mocks.speech).not.toHaveBeenCalled();
  });
});