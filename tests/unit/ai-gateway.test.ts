import { describe, expect, it } from "vitest";
import { resolveInferenceProviderConfig, resolvePlanningModel } from "@autera/ai-gateway";

describe("AI inference provider configuration", () => {
  it("configures OpenRouter with its default endpoint and attribution headers", () => {
    const config = resolveInferenceProviderConfig({
      AUTERA_AI_PROVIDER: "openrouter",
      OPENROUTER_API_KEY: "test-key",
      OPENROUTER_HTTP_REFERER: "https://autera.example",
      OPENROUTER_APP_NAME: "Autera",
    });
    expect(config).toMatchObject({
      kind: "openrouter",
      apiKey: "test-key",
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: { "HTTP-Referer": "https://autera.example", "X-Title": "Autera" },
    });
  });

  it("configures Tinker with its OpenAI-compatible inference endpoint", () => {
    expect(resolveInferenceProviderConfig({ AUTERA_AI_PROVIDER: "tinker", TINKER_API_KEY: "test-key" })).toMatchObject({
      kind: "tinker",
      apiKey: "test-key",
      baseURL: "https://tinker.thinkingmachines.dev/services/tinker-prod/oai/api/v1",
    });
  });

  it("auto-detects provider credentials and resolves provider-specific models", () => {
    expect(resolveInferenceProviderConfig({ OPENROUTER_API_KEY: "router-key" }).kind).toBe("openrouter");
    expect(resolveInferenceProviderConfig({ TINKER_API_KEY: "tinker-key" }).kind).toBe("tinker");
    expect(resolvePlanningModel({ OPENROUTER_MODEL: "provider/model" })).toBe("provider/model");
    expect(resolvePlanningModel({ AUTERA_PLANNING_MODEL: "preferred", TINKER_MODEL: "fallback" })).toBe("preferred");
  });
});
