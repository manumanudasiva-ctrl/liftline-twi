import "server-only";

import { getAiEnv } from "@/lib/env";

type CallLLMInput = {
  system: string;
  user: string;
  maxTokens?: number;
};

export type CallLLMResult = {
  text: string;
  provider: "openai" | "anthropic";
  model: string;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
};

export class AIProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AIProviderError";
  }
}

function redact(text: string, secret: string | undefined) {
  return secret ? text.replaceAll(secret, "[redacted]") : text;
}

async function readProviderResponse(response: Response, apiKey: string | undefined) {
  const body = await response.text();
  const safeBody = redact(body.slice(0, 500), apiKey);
  if (!response.ok) {
    throw new AIProviderError(`AI provider returned ${response.status}: ${safeBody || "no response body"}`);
  }

  try {
    return JSON.parse(body) as Record<string, unknown>;
  } catch {
    throw new AIProviderError("The AI provider returned invalid JSON.");
  }
}

export async function callLLM({ system, user, maxTokens = 600 }: CallLLMInput): Promise<CallLLMResult> {
  const env = getAiEnv();
  const provider = env.AI_PROVIDER;
  const model = env.AI_MODEL ?? "none";

  if (!env.AI_API_KEY) throw new AIProviderError("AI_API_KEY not configured");
  if (!env.AI_MODEL) throw new AIProviderError("AI_MODEL not configured");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  const startedAt = Date.now();

  try {
    const response = provider === "openai"
      ? await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          signal: controller.signal,
          headers: { Authorization: `Bearer ${env.AI_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: env.AI_MODEL,
            messages: [{ role: "system", content: system }, { role: "user", content: user }],
            max_tokens: maxTokens,
            temperature: 0.4,
            response_format: { type: "json_object" },
          }),
        })
      : await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          signal: controller.signal,
          headers: { "x-api-key": env.AI_API_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
          body: JSON.stringify({ model: env.AI_MODEL, system, max_tokens: maxTokens, messages: [{ role: "user", content: user }] }),
        });

    const payload = await readProviderResponse(response, env.AI_API_KEY);
    const text = provider === "openai"
      ? (((payload.choices as Array<{ message?: { content?: string } }> | undefined)?.[0]?.message?.content) ?? "")
      : (((payload.content as Array<{ text?: string }> | undefined)?.[0]?.text) ?? "");
    if (!text) throw new AIProviderError("The AI provider returned an empty response.");

    const usage = payload.usage as { prompt_tokens?: number; completion_tokens?: number; input_tokens?: number; output_tokens?: number } | undefined;
    return {
      text,
      provider,
      model,
      latencyMs: Date.now() - startedAt,
      inputTokens: usage?.prompt_tokens ?? usage?.input_tokens,
      outputTokens: usage?.completion_tokens ?? usage?.output_tokens,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new AIProviderError("The AI provider request timed out after 20 seconds.");
    if (error instanceof AIProviderError) throw error;
    throw new AIProviderError(error instanceof Error ? error.message : "The AI provider request failed.");
  } finally {
    clearTimeout(timeout);
  }
}
