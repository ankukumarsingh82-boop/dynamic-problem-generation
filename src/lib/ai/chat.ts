import { requireAzureOpenAiEndpoint } from "@/lib/ai/azure-config";
import { formatAiFetchError } from "@/lib/ai/fetch-error";

export async function chatCompletion(opts: {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  const endpoint = requireAzureOpenAiEndpoint();
  const apiKey = process.env.AZURE_OPENAI_API_KEY ?? process.env.OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_CHAT_DEPLOYMENT ?? process.env.OPENAI_MODEL ?? "gpt-4o";
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-12-01-preview";
  const maxOut = opts.maxTokens ?? defaultMaxCompletionTokens(deployment);

  const messages = [
    { role: "system" as const, content: opts.system },
    { role: "user" as const, content: opts.user },
  ];

  if (process.env.AZURE_OPENAI_API_KEY) {
    const url = `${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;
    const body = buildAzureChatBody(deployment, messages, maxOut, opts.temperature);
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": process.env.AZURE_OPENAI_API_KEY,
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw formatAiFetchError(err, "chat completion");
    }
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Azure OpenAI error (${res.status}): ${errText.slice(0, 300)}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string }; finish_reason?: string }[];
    };
    const choice = data.choices?.[0];
    const content = choice?.message?.content?.trim() ?? "";
    if (!content) {
      console.warn(
        `[chatCompletion] empty content from ${deployment}; finish_reason=${choice?.finish_reason ?? "unknown"}`
      );
    }
    return content;
  }

  if (process.env.OPENAI_API_KEY) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: deployment,
        messages,
        temperature: opts.temperature ?? 0.4,
        max_tokens: maxOut,
      }),
    });
    if (!res.ok) throw new Error(`OpenAI error: ${await res.text()}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content?.trim() ?? "";
  }

  throw new Error("Configure AZURE_OPENAI_* or OPENAI_API_KEY for generation");
}

/** GPT-5 / o-series Azure deployments reject max_tokens and temperature. */
function isGpt5OrReasoningDeployment(deployment: string): boolean {
  return /gpt-5|^o[13]/i.test(deployment);
}

function defaultMaxCompletionTokens(deployment: string): number {
  const env = parseInt(process.env.GENERATION_MAX_COMPLETION_TOKENS ?? "", 10);
  if (Number.isFinite(env) && env > 0) return env;
  return isGpt5OrReasoningDeployment(deployment) ? 8192 : 2500;
}

function buildAzureChatBody(
  deployment: string,
  messages: { role: "system" | "user"; content: string }[],
  maxOut: number,
  temperature?: number
): Record<string, unknown> {
  const body: Record<string, unknown> = { messages, max_completion_tokens: maxOut };

  if (isGpt5OrReasoningDeployment(deployment)) {
    const effort = process.env.GENERATION_REASONING_EFFORT ?? "low";
    body.reasoning_effort = effort;
  } else {
    body.temperature = temperature ?? 0.4;
  }

  return body;
}

export function stripJsonFences(raw: string): string {
  const t = raw.trim();
  const m = t.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  return m ? m[1].trim() : t;
}
