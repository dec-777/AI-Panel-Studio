export interface ConfigProviderPort {
  get(key: string): string | undefined;
}
