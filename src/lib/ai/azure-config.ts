/**
 * Azure OpenAI endpoint: https://{resource-name}.openai.azure.com
 * When AZURE_OPENAI_INSTANCE is set, it wins (key + resource must match).
 * Otherwise use AZURE_OPENAI_ENDPOINT if set.
 */
export function resolveAzureOpenAiEndpoint(): string | null {
  const instance = process.env.AZURE_OPENAI_INSTANCE?.trim();
  if (instance) {
    const host = instance
      .replace(/^https?:\/\//i, "")
      .replace(/\/$/, "")
      .replace(/\.openai\.azure\.com$/i, "");
    if (host) {
      return `https://${host}.openai.azure.com`;
    }
  }

  const explicit = process.env.AZURE_OPENAI_ENDPOINT?.trim();
  if (explicit) {
    return explicit.replace(/\/$/, "");
  }

  return null;
}

export function requireAzureOpenAiEndpoint(): string {
  const endpoint = resolveAzureOpenAiEndpoint();
  if (!endpoint) {
    throw new Error(
      "Configure AZURE_OPENAI_ENDPOINT or AZURE_OPENAI_INSTANCE (resource name) for Azure OpenAI"
    );
  }
  return endpoint;
}
