import { describe, expect, it } from "vitest";
import { customModelFor } from "./ai.server";

describe("customModelFor", () => {
  it("uses the Lovable gateway when no own key is set", () => {
    expect(customModelFor("text", {})).toBeNull();
    expect(customModelFor("vision", { LLM_MODEL: "x" })).toBeNull();
  });

  it("uses the own provider for text and photo import when a key is set", () => {
    const env = { LLM_API_KEY: "k", LLM_MODEL: "text-m", LLM_VISION_MODEL: "vision-m" };
    expect(customModelFor("text", env)).toBe("text-m");
    expect(customModelFor("vision", env)).toBe("vision-m");
  });

  it("keeps drawing grading on the gateway unless a drawing model is chosen", () => {
    expect(customModelFor("drawing", { LLM_API_KEY: "k" })).toBeNull();
    expect(customModelFor("drawing", { LLM_API_KEY: "k", LLM_DRAWING_MODEL: "d" })).toBe("d");
  });
});
