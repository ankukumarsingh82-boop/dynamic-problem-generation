import { resolveAzureOpenAiEndpoint } from "@/lib/ai/azure-config";

const EMBEDDING_DIM = 1536;

export async function embedQuery(text: string): Promise<number[] | null> {
  const endpoint = resolveAzureOpenAiEndpoint();
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const deployment =
    process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT ?? "text-embedding-3-large";
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-12-01-preview";

  if (!endpoint || !apiKey) {
    return null;
  }

  const url = `${endpoint}/openai/deployments/${deployment}/embeddings?api-version=${apiVersion}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({ input: text }),
  });

  if (!res.ok) {
    console.warn("Embedding failed:", await res.text());
    return null;
  }

  const data = (await res.json()) as { data?: { embedding?: number[] }[] };
  const embedding = data.data?.[0]?.embedding;
  if (!embedding || embedding.length !== EMBEDDING_DIM) {
    return null;
  }
  return embedding;
}

export { EMBEDDING_DIM };
