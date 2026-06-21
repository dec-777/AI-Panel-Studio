export interface SchemaValidationResult { success: boolean; error?: string; }
export interface SchemaValidatorPort {
  validateLineup(data: unknown): SchemaValidationResult;
}
export class FakeSchemaValidator implements SchemaValidatorPort {
  validateLineup(): SchemaValidationResult { return { success: true }; }
}
