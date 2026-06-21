import { HttpClient } from "./http_client.js";

export const API_BASE = "http://localhost:3000/api";
const http = new HttpClient({ baseUrl: API_BASE, timeoutMs: 30000 });

export async function fetchDiscussions() {
  return http.get<{ items: any[]; total: number }>("/discussions");
}

export async function createDiscussion(topic: string, expertCount?: number) {
  return http.post<{ discussion: any; participants: any[] }>("/discussions", { topic, expertCount });
}

export async function fetchDiscussionDetail(id: string) {
  return http.get<any>(`/discussions/${id}`);
}

export async function startDiscussion(id: string) {
  return http.post<any>(`/discussions/${id}/start`, {});
}

export async function endDiscussion(id: string) {
  return http.post<any>(`/discussions/${id}/end`, {});
}

export async function deleteDiscussion(id: string) {
  return http.del<{ success: boolean }>(`/discussions/${id}`);
}
