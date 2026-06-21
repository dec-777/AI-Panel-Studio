export interface OrchestratorRunnerPort {
  start(discussionId: string): void;
  stop(discussionId: string): void;
  isRunning(discussionId: string): boolean;
}
