import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { pronunciationInputSchema } from "./pronunciation";

export const checkPronunciation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { audio: string; hanzi: string; pinyin: string }) => pronunciationInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { assessPronunciation } = await import("./pronunciation.server");
    return assessPronunciation(data);
  });
