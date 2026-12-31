import type { StreamingProvider } from "./types";

/**
 * Runtime registry for provider adapters.
 *
 * No providers are registered by default. An adapter should be added only
 * after its official API/integration and TSUKI's playback rights are in place.
 */
export class ProviderRegistry {
  private readonly providers = new Map<string, StreamingProvider>();

  register(provider: StreamingProvider): void {
    const key = provider.id.trim().toLowerCase();
    if (!key) throw new Error("A streaming provider must have an id.");
    if (this.providers.has(key)) {
      throw new Error(`Streaming provider "${key}" is already registered.`);
    }
    this.providers.set(key, provider);
  }

  unregister(providerId: string): boolean {
    return this.providers.delete(providerId.trim().toLowerCase());
  }

  get(providerId: string): StreamingProvider | undefined {
    return this.providers.get(providerId.trim().toLowerCase());
  }

  list(): StreamingProvider[] {
    return Array.from(this.providers.values());
  }

  listConfigured(): StreamingProvider[] {
    return this.list().filter((provider) => provider.isConfigured());
  }
}

export const streamingProviders = new ProviderRegistry();
