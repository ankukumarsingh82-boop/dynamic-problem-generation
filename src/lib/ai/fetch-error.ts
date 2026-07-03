/** Turn low-level fetch/network errors into actionable messages for teachers. */
export function formatAiFetchError(err: unknown, context: string): Error {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes("fetch failed") || msg.includes("econnrefused") || msg.includes("enotfound")) {
      return new Error(
        `Could not reach Azure OpenAI (${context}). Check AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY, and your network connection.`
      );
    }
    return err;
  }
  return new Error(`${context} failed`);
}
