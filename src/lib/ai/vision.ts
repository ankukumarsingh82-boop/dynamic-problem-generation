import { stripJsonFences } from "@/lib/ai/chat";
import { requireAzureOpenAiEndpoint } from "@/lib/ai/azure-config";
import { formatAiFetchError } from "@/lib/ai/fetch-error";

type VisionMessage = {
  role: "system" | "user";
  content: string | VisionContentPart[];
};

type VisionContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail?: "low" | "high" | "auto" } };

function visionDeployment(): string {
  return (
    process.env.AZURE_OPENAI_VISION_DEPLOYMENT ??
    process.env.AZURE_OPENAI_CHAT_DEPLOYMENT ??
    process.env.OPENAI_MODEL ??
    "gpt-4o"
  );
}

function isGpt5OrReasoningDeployment(deployment: string): boolean {
  return /gpt-5|^o[13]/i.test(deployment);
}

function buildAzureVisionBody(
  deployment: string,
  messages: VisionMessage[],
  maxOut: number
): Record<string, unknown> {
  const body: Record<string, unknown> = { messages, max_completion_tokens: maxOut };
  if (isGpt5OrReasoningDeployment(deployment)) {
    body.reasoning_effort = process.env.GENERATION_REASONING_EFFORT ?? "low";
  } else {
    body.temperature = 0.2;
  }
  return body;
}

export async function chatVisionCompletion(opts: {
  system: string;
  userText: string;
  imageBase64: string;
  mimeType: string;
  maxTokens?: number;
}): Promise<string> {
  const endpoint = requireAzureOpenAiEndpoint();
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const deployment = visionDeployment();
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-12-01-preview";
  const maxOut = opts.maxTokens ?? 4000;

  if (!apiKey) {
    throw new Error("Configure AZURE_OPENAI_API_KEY for image extraction");
  }

  const dataUrl = `data:${opts.mimeType};base64,${opts.imageBase64}`;
  const messages: VisionMessage[] = [
    { role: "system", content: opts.system },
    {
      role: "user",
      content: [
        { type: "text", text: opts.userText },
        { type: "image_url", image_url: { url: dataUrl, detail: "high" } },
      ],
    },
  ];

  const url = `${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify(buildAzureVisionBody(deployment, messages, maxOut)),
    });
  } catch (err) {
    throw formatAiFetchError(err, "vision extraction");
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Azure vision error (${res.status}): ${errText.slice(0, 400)}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

export { stripJsonFences };
