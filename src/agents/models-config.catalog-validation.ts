/** Structural rules shared by generated catalog publication and registry reads. */
export function findCatalogProviderValidationError(
  providerName: string,
  provider: {
    api?: string;
    baseUrl?: string;
    models?: readonly { api?: string; id: string; contextWindow?: number; maxTokens?: number }[];
  },
): string | undefined {
  const models = provider.models ?? [];
  if (models.length > 0 && !provider.baseUrl) {
    return `Provider ${providerName}: "baseUrl" is required when defining custom models.`;
  }
  for (const model of models) {
    if (!provider.api && !model.api) {
      return `Provider ${providerName}, model ${model.id}: no "api" specified. Set at provider or model level.`;
    }
    if (!model.id) {
      return `Provider ${providerName}: model missing "id"`;
    }
    for (const field of ["contextWindow", "maxTokens"] as const) {
      const limit = model[field];
      if (limit !== undefined && limit <= 0) {
        return `Provider ${providerName}, model ${model.id}: invalid ${field}`;
      }
    }
  }
  return undefined;
}
