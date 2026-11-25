import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const envSchema = z.enum(["sandbox", "live"]);

export const resolvePaddlePrice = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ priceId: z.string().regex(/^[a-z0-9_]+$/), environment: envSchema }).parse(data))
  .handler(async ({ data }) => {
    const { gatewayFetch } = await import("@/lib/paddle.server");
    const response = await gatewayFetch(data.environment, `/prices?external_id=${encodeURIComponent(data.priceId)}`);
    if (!response.ok) throw new Error(`Price lookup failed [${response.status}]`);
    const result = (await response.json()) as { data?: { id: string }[] };
    const id = result.data?.[0]?.id;
    if (!id) throw new Error("Price not found");
    return id;
  });

/** Opens the hosted billing portal (cancel, change card, invoices) for the caller's own subscription. */
export const createBillingPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ environment: envSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: sub, error } = await context.supabase.from("subscriptions")
      .select("paddle_customer_id,paddle_subscription_id")
      .eq("user_id", context.userId).eq("environment", data.environment)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("Abo konnte nicht geladen werden.");
    if (!sub) throw new Error("Kein Abo gefunden.");
    const { getPaddleClient } = await import("@/lib/paddle.server");
    const session = await getPaddleClient(data.environment).customerPortalSessions.create(sub.paddle_customer_id, [sub.paddle_subscription_id]);
    return session.urls.general.overview;
  });
