import type { Response } from "express";

export class SseConnectionManager {
  private clients = new Map<string, Set<Response>>();

  addClient(discussionId: string, res: Response): void {
    if (!this.clients.has(discussionId)) this.clients.set(discussionId, new Set());
    this.clients.get(discussionId)!.add(res);
    res.on("close", () => { this.clients.get(discussionId)?.delete(res); });
  }

  publish(discussionId: string, event: { type: string; payload: unknown }): void {
    const clients = this.clients.get(discussionId);
    if (!clients) return;
    const data = `data: ${JSON.stringify(event)}\n\n`;
    for (const res of clients) res.write(data);
  }
}

export const sseManager = new SseConnectionManager();
