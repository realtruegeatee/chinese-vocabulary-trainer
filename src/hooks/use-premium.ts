import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getPaddleEnvironment } from "@/lib/paddle";

export const premiumQueryKey = ["premium"] as const;

export function usePremium(options: { poll?: boolean } = {}) {
  return useQuery({
    refetchInterval: (q) => (options.poll && !q.state.data?.hasPremium ? 3000 : false),
    queryKey: premiumQueryKey,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const user = auth.session?.user;
      if (!user) return { user: null, hasPremium: false, subscription: null };
      const env = getPaddleEnvironment();
      const [premium, sub] = await Promise.all([
        supabase.rpc("has_premium", { check_env: env }),
        supabase.from("subscriptions").select("*").eq("user_id", user.id).eq("environment", env)
          .order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (premium.error) throw premium.error;
      return { user, hasPremium: premium.data === true, subscription: sub.data ?? null };
    },
  });
}
