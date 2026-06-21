import type { ConfigProviderPort } from "../../application/discussion/ports/config_provider_port.js";
export class FakeConfigProvider implements ConfigProviderPort {
  constructor(private env: Record<string, string>) {}
  get(key: string): string | undefined { return this.env[key]; }
}
