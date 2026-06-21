import { FakeLineupGenerator } from "../../../tests/fakes/fake_lineup_generator.js";
import type { ConfigProviderPort } from "../../application/discussion/ports/config_provider_port.js";
import type { LineupGeneratorPort } from "../../application/discussion/ports/lineup_generator_port.js";

export function selectLineupGenerator(config: ConfigProviderPort): LineupGeneratorPort {
  const useFake = config.get("USE_FAKE_LLM") === "true";
  if (useFake) return new FakeLineupGenerator();
  throw new Error("Real Deepseek adapter not yet implemented (Task 27)");
}
