import { resolvePaddlePrice } from "@/utils/payments.functions";

const clientToken = import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"] as string | undefined;

type PaddleGlobal = {
  Environment: { set: (env: string) => void };
  Initialize: (opts: { token: string; eventCallback?: (event: { name?: string }) => void }) => void;
  Checkout: { open: (opts: unknown) => void };
};
declare global { interface Window { Paddle?: PaddleGlobal } }

export function getPaddleEnvironment(): "sandbox" | "live" {
  return clientToken?.startsWith("test_") ? "sandbox" : "live";
}

let ready: Promise<PaddleGlobal> | null = null;
const listeners = new Set<(name: string) => void>();
export function onPaddleEvent(fn: (name: string) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

export function initializePaddle(): Promise<PaddleGlobal> {
  if (!clientToken) return Promise.reject(new Error("Zahlungen sind nicht konfiguriert."));
  ready ??= new Promise<PaddleGlobal>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.onload = () => {
      const paddle = window.Paddle;
      if (!paddle) { reject(new Error("Kasse konnte nicht geladen werden.")); return; }
      paddle.Environment.set(getPaddleEnvironment() === "sandbox" ? "sandbox" : "production");
      paddle.Initialize({ token: clientToken, eventCallback: (e) => { if (e.name) listeners.forEach((l) => l(e.name!)); } });
      resolve(paddle);
    };
    script.onerror = () => { ready = null; reject(new Error("Kasse konnte nicht geladen werden.")); };
    document.head.appendChild(script);
  });
  return ready;
}

export async function openPremiumCheckout(user: { id: string; email?: string | undefined }) {
  const paddle = await initializePaddle();
  const priceId = await resolvePaddlePrice({ data: { priceId: "premium_monthly", environment: getPaddleEnvironment() } });
  paddle.Checkout.open({
    items: [{ priceId, quantity: 1 }],
    ...(user.email ? { customer: { email: user.email } } : {}),
    customData: { userId: user.id },
    settings: { displayMode: "overlay", successUrl: `${window.location.origin}/premium?checkout=success`, allowLogout: false, variant: "one-page", locale: "de" },
  });
}
