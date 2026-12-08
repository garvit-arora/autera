import OpenAI from "openai";
import { z, type ZodType } from "zod";

export interface InferenceUsage { inputTokens: number; outputTokens: number; totalTokens: number; providerReported: boolean }
export interface StructuredInferenceResult<T> { value: T; usage: InferenceUsage; model: string; durationMs: number; requestId?: string }
export type ConversationMessage = { role: "user" | "assistant"; content: string };
type CompletionOptions = { model: string; system: string; timeoutMs?: number; maxTokens?: number };

export interface InferenceProvider {
  isConfigured(): boolean;
  generateText(input: CompletionOptions & { messages: ConversationMessage[] }): Promise<StructuredInferenceResult<string>>;
  generateStructured<T>(input: { model: string; system: string; prompt: string; schema: ZodType<T>; timeoutMs?: number; maxTokens?: number }): Promise<StructuredInferenceResult<T>>;
}

export type InferenceProviderKind = "netlify" | "openrouter" | "tinker" | "openai-compatible";
export interface InferenceProviderConfig { kind: InferenceProviderKind; apiKey?: string; baseURL?: string; defaultHeaders?: Record<string, string> }
type ProviderEnvironment = Readonly<Record<string, string | undefined>>;

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const TINKER_BASE_URL = "https://tinker.thinkingmachines.dev/services/tinker-prod/oai/api/v1";

export function resolveInferenceProviderConfig(env: ProviderEnvironment = process.env): InferenceProviderConfig {
  const requested = env.AUTERA_AI_PROVIDER?.trim().toLowerCase();
  const kind: InferenceProviderKind = requested === "openrouter" || requested === "tinker" || requested === "openai-compatible" || requested === "netlify"
    ? requested
    : env.OPENROUTER_API_KEY ? "openrouter" : env.TINKER_API_KEY ? "tinker" : "netlify";

  if (kind === "openrouter") {
    const defaultHeaders: Record<string, string> = {};
    if (env.OPENROUTER_HTTP_REFERER) defaultHeaders["HTTP-Referer"] = env.OPENROUTER_HTTP_REFERER;
    if (env.OPENROUTER_APP_NAME) defaultHeaders["X-Title"] = env.OPENROUTER_APP_NAME;
    return { kind, apiKey: env.OPENROUTER_API_KEY, baseURL: env.OPENROUTER_BASE_URL || OPENROUTER_BASE_URL, defaultHeaders };
  }
  if (kind === "tinker") return { kind, apiKey: env.TINKER_API_KEY, baseURL: env.TINKER_BASE_URL || TINKER_BASE_URL };
  if (kind === "openai-compatible") return { kind, apiKey: env.AUTERA_AI_API_KEY, baseURL: env.AUTERA_AI_BASE_URL };
  return {
    kind,
    apiKey: env.NETLIFY_AI_GATEWAY_KEY || env.OPENAI_API_KEY,
    baseURL: env.NETLIFY_AI_GATEWAY_URL || env.OPENAI_BASE_URL,
  };
}

export function resolvePlanningModel(env: ProviderEnvironment = process.env): string | undefined {
  return env.AUTERA_PLANNING_MODEL || env.OPENROUTER_MODEL || env.TINKER_MODEL;
}

export class OpenAiCompatibleProvider implements InferenceProvider {
  readonly kind: InferenceProviderKind;
  constructor(private readonly config: InferenceProviderConfig = resolveInferenceProviderConfig()) { this.kind = config.kind; }
  isConfigured(): boolean { return Boolean(this.config.apiKey && this.config.baseURL); }

  async generateStructured<T>(input: { model: string; system: string; prompt: string; schema: ZodType<T>; timeoutMs?: number; maxTokens?: number }): Promise<StructuredInferenceResult<T>> {
    const response = await this.complete({
      ...input,
      system: `${input.system}\nReturn one JSON object matching this schema:\n${JSON.stringify(z.toJSONSchema(input.schema))}`,
      messages: [{ role: "user", content: input.prompt }],
    }, true);
    const normalized = response.value.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    return { ...response, value: input.schema.parse(JSON.parse(normalized)) };
  }

  generateText(input: CompletionOptions & { messages: ConversationMessage[] }): Promise<StructuredInferenceResult<string>> {
    return this.complete(input, false);
  }

  private async complete(input: CompletionOptions & { messages: ConversationMessage[] }, structured: boolean): Promise<StructuredInferenceResult<string>> {
    if (!this.isConfigured()) throw new Error(`${this.kind} inference provider is not configured`);
    const started = performance.now();
    const client = new OpenAI({
      apiKey: this.config.apiKey,
      baseURL: this.config.baseURL,
      defaultHeaders: this.config.defaultHeaders,
      timeout: input.timeoutMs ?? 45_000,
      maxRetries: 2
    });
    const response = await client.chat.completions.create({
      model: input.model,
      ...(input.maxTokens ? { max_completion_tokens: input.maxTokens } : {}),
      ...(structured && this.kind !== "tinker" ? { response_format: { type: "json_object" } as const } : {}),
      ...(structured ? { temperature: 0 } : {}),
      messages: [{ role: "system", content: input.system }, ...input.messages]
    });
    const content = response.choices[0]?.message.content?.trim();
    if (!content) throw new Error(`${this.kind} returned no answer text`);
    return {
      value: content,
      model: response.model,
      durationMs: Math.round(performance.now() - started),
      requestId: response._request_id ?? undefined,
      usage: {
        inputTokens: response.usage?.prompt_tokens ?? 0,
        outputTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
        providerReported: Boolean(response.usage)
      }
    };
  }
}

/** Backward-compatible export for callers that explicitly require Netlify AI Gateway. */
export class NetlifyAiGatewayProvider extends OpenAiCompatibleProvider {
  constructor() { super(resolveInferenceProviderConfig({ ...process.env, AUTERA_AI_PROVIDER: "netlify" })); }
}

export function createInferenceProvider(): OpenAiCompatibleProvider { return new OpenAiCompatibleProvider(resolveInferenceProviderConfig()); }

export const CompiledObjectiveSchema = z.object({
  summary: z.string().min(10),
  requirements: z.array(z.object({ id: z.string().min(1), statement: z.string().min(5), acceptanceCriteria: z.array(z.string().min(3)).min(1) })).min(1).max(20),
  tasks: z.array(z.object({
    id: z.string().min(1), title: z.string().min(3), description: z.string().min(10), dependencies: z.array(z.string()),
    requiredCapabilities: z.array(z.object({ name: z.string(), weight: z.number().positive(), minimumLevel: z.number().int().min(1).max(5) })),
    verification: z.array(z.object({ type: z.enum(["unit", "integration", "typecheck", "lint", "contract", "browser", "build", "schema", "static", "mutation"]), procedure: z.string().min(3), required: z.boolean() })).min(1)
  })).min(1).max(20)
});
export type CompiledObjective = z.infer<typeof CompiledObjectiveSchema>;
