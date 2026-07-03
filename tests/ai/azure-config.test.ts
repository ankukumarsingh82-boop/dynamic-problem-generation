import { afterEach, describe, expect, it } from "vitest";
import { resolveAzureOpenAiEndpoint } from "@/lib/ai/azure-config";

describe("resolveAzureOpenAiEndpoint", () => {
  const env = process.env;

  afterEach(() => {
    process.env = { ...env };
  });

  it("prefers AZURE_OPENAI_INSTANCE over AZURE_OPENAI_ENDPOINT when both set", () => {
    process.env.AZURE_OPENAI_ENDPOINT = "https://custom.openai.azure.com/";
    process.env.AZURE_OPENAI_INSTANCE = "mathema-aoai-eus-b8388";
    expect(resolveAzureOpenAiEndpoint()).toBe(
      "https://mathema-aoai-eus-b8388.openai.azure.com"
    );
  });

  it("uses AZURE_OPENAI_ENDPOINT when instance is not set", () => {
    delete process.env.AZURE_OPENAI_INSTANCE;
    process.env.AZURE_OPENAI_ENDPOINT = "https://custom.openai.azure.com/";
    expect(resolveAzureOpenAiEndpoint()).toBe("https://custom.openai.azure.com");
  });

  it("derives endpoint from AZURE_OPENAI_INSTANCE resource name", () => {
    delete process.env.AZURE_OPENAI_ENDPOINT;
    process.env.AZURE_OPENAI_INSTANCE = "mathema-aoai-eus-b8388";
    expect(resolveAzureOpenAiEndpoint()).toBe(
      "https://mathema-aoai-eus-b8388.openai.azure.com"
    );
  });

  it("normalizes instance when full host is provided", () => {
    delete process.env.AZURE_OPENAI_ENDPOINT;
    process.env.AZURE_OPENAI_INSTANCE = "https://my-resource.openai.azure.com";
    expect(resolveAzureOpenAiEndpoint()).toBe("https://my-resource.openai.azure.com");
  });

  it("returns null when neither endpoint nor instance is set", () => {
    delete process.env.AZURE_OPENAI_ENDPOINT;
    delete process.env.AZURE_OPENAI_INSTANCE;
    expect(resolveAzureOpenAiEndpoint()).toBeNull();
  });
});
