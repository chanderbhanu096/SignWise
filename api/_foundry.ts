import { AzureCliCredential, ManagedIdentityCredential } from "@azure/identity";
import { ApiFailure } from "./_http";

export type ModelContent = string | (
  { type: "text"; text: string } |
  { type: "image_url"; image_url: { url: string } }
)[];

type FoundryConfig = {
  endpoint: string;
  agent: string;
  version: string;
  model: string;
};

const scope = "https://ai.azure.com/.default";
let credential: AzureCliCredential | ManagedIdentityCredential | undefined;

export function foundryConfig(): FoundryConfig | undefined {
  const { FOUNDRY_PROJECT_ENDPOINT, FOUNDRY_AGENT_NAME, FOUNDRY_AGENT_VERSION, FOUNDRY_MODEL_DEPLOYMENT } = process.env;
  if (!FOUNDRY_PROJECT_ENDPOINT && !FOUNDRY_AGENT_NAME && !FOUNDRY_AGENT_VERSION && !FOUNDRY_MODEL_DEPLOYMENT) return;
  if (!FOUNDRY_PROJECT_ENDPOINT || !FOUNDRY_AGENT_NAME || !FOUNDRY_AGENT_VERSION || !FOUNDRY_MODEL_DEPLOYMENT) {
    throw new ApiFailure("service_configuration_error", 503);
  }
  let endpoint: URL;
  try {
    endpoint = new URL(FOUNDRY_PROJECT_ENDPOINT);
  } catch {
    throw new ApiFailure("service_configuration_error", 503);
  }
  if (endpoint.protocol !== "https:" || !endpoint.hostname.endsWith(".services.ai.azure.com") ||
      !/^\/api\/projects\/[^/]+\/?$/.test(endpoint.pathname) ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new ApiFailure("service_configuration_error", 503);
  }
  return {
    endpoint: endpoint.href.replace(/\/$/, ""),
    agent: FOUNDRY_AGENT_NAME,
    version: FOUNDRY_AGENT_VERSION,
    model: FOUNDRY_MODEL_DEPLOYMENT,
  };
}

type FoundryReply = {
  status?: string;
  incomplete_details?: { reason?: string };
  output?: { type: string; content?: { type: string; text?: string }[] }[];
};

export async function completeWithFoundry(
  config: FoundryConfig,
  system: string,
  content: ModelContent,
  maxTokens: number,
  useAgent: boolean,
  signal: AbortSignal,
): Promise<string> {
  credential ??= process.env.IDENTITY_ENDPOINT ? new ManagedIdentityCredential() : new AzureCliCredential();
  const token = await credential.getToken(scope, { abortSignal: signal }).catch(() => {
    signal.throwIfAborted();
    throw new ApiFailure("service_authentication_failed", 503);
  });
  if (!token) throw new ApiFailure("service_authentication_failed", 503);

  const input = typeof content === "string" ? content : [{
    role: "user",
    content: content.map((item) => item.type === "text"
      ? { type: "input_text", text: item.text }
      : { type: "input_image", image_url: item.image_url.url, detail: "auto" }),
  }];
  const routing = useAgent
    ? { agent_reference: { type: "agent_reference", name: config.agent, version: config.version } }
    : { model: config.model, instructions: system, text: { format: { type: "json_object" } }, max_output_tokens: maxTokens };
  const response = await fetch(`${config.endpoint}/openai/v1/responses`, {
    method: "POST",
    headers: { authorization: `Bearer ${token.token}`, "content-type": "application/json" },
    body: JSON.stringify({
      ...routing,
      input,
      store: false,
    }),
    signal,
  }).catch(() => {
    signal.throwIfAborted();
    throw new ApiFailure("service_unavailable", 503);
  });
  if (!response.ok) {
    await response.body?.cancel();
    if (response.status === 401) throw new ApiFailure("service_authentication_failed", 503);
    if (response.status === 403) throw new ApiFailure("service_access_denied", 503);
    if (response.status === 404) throw new ApiFailure("service_configuration_error", 503);
    if (response.status === 429) throw new ApiFailure("service_limit_reached", 503);
    if (response.status >= 500) throw new ApiFailure("service_unavailable", 503);
    throw new ApiFailure("provider_request_rejected", 502);
  }
  const result = await response.json() as FoundryReply;
  if (result.incomplete_details?.reason === "max_output_tokens") throw new ApiFailure("response_truncated", 502);
  if (result.status !== "completed") throw new ApiFailure("model_response_invalid", 502);
  return result.output?.flatMap((item) => item.type === "message"
    ? (item.content ?? []).filter((part) => part.type === "output_text").map((part) => part.text ?? "")
    : []).join("") ?? "";
}
