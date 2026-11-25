import { createFileRoute } from "@tanstack/react-router";

type PaddleEnv = "sandbox" | "live";
type SubData = {
  id: string; customerId: string; status: string;
  currentBillingPeriod?: { startsAt?: string; endsAt?: string } | null;
  scheduledChange?: { action?: string } | null;
  customData?: { userId?: string } | null;
  items: { price: { importMeta?: { externalId?: string } | null }; product?: { importMeta?: { externalId?: string } | null } }[];
};

async function upsertSubscription(data: SubData, env: PaddleEnv) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const item = data.items[0];
  const priceId = item?.price.importMeta?.externalId;
  const productId = item?.product?.importMeta?.externalId;
  const row = {
    status: data.status,
    current_period_start: data.currentBillingPeriod?.startsAt ?? null,
    current_period_end: data.currentBillingPeriod?.endsAt ?? null,
    cancel_at_period_end: data.scheduledChange?.action === "cancel",
    updated_at: new Date().toISOString(),
  };
  const userId = data.customData?.userId;
  if (userId && priceId && productId) {
    // Upsert covers events arriving out of order (update before create).
    const { error } = await supabaseAdmin.from("subscriptions").upsert({
      ...row, user_id: userId, paddle_subscription_id: data.id, paddle_customer_id: data.customerId,
      product_id: productId, price_id: priceId, environment: env,
    }, { onConflict: "paddle_subscription_id" });
    if (error) throw new Error(`Subscription save failed: ${error.message}`);
    return;
  }
  const { error } = await supabaseAdmin.from("subscriptions").update(row).eq("paddle_subscription_id", data.id).eq("environment", env);
  if (error) throw new Error(`Subscription update failed: ${error.message}`);
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: { handlers: { POST: async ({ request }) => {
    const envParam = new URL(request.url).searchParams.get("env");
    if (envParam !== "sandbox" && envParam !== "live") return new Response("Bad env", { status: 400 });
    const { verifyWebhook, EventName } = await import("@/lib/paddle.server");
    let event;
    try { event = await verifyWebhook(request, envParam); }
    catch (e) { console.error("Webhook verification failed", e); return new Response("Invalid signature", { status: 400 }); }
    try {
      switch (event.eventType) {
        case EventName.SubscriptionCreated:
        case EventName.SubscriptionUpdated:
        case EventName.SubscriptionCanceled:
          await upsertSubscription(event.data as unknown as SubData, envParam);
          break;
        default: console.log("Unhandled event:", event.eventType);
      }
      return Response.json({ received: true });
    } catch (e) {
      console.error("Webhook processing failed", e);
      return new Response("Processing error", { status: 500 });
    }
  } } },
});
