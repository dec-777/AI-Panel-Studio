import { ApiError } from "./api_error.js";

export interface HttpClientConfig {
  baseUrl: string;
  timeoutMs?: number;
}

export class HttpClient {
  constructor(private config: HttpClientConfig) {}

  async get<T = any>(path: string): Promise<T> {
    return this.request<T>("GET", path);
  }

  async post<T = any>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body);
  }

  async del<T = any>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs ?? 15000);

    try {
      const res = await fetch(`${this.config.baseUrl}${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (!res.ok) {
        let errorBody: unknown;
        try { errorBody = await res.json(); } catch { errorBody = null; }
        const msg = (errorBody as any)?.error ?? `请求失败 (${res.status})`;
        throw new ApiError(msg, res.status, errorBody);
      }

      const text = await res.text();
      if (!text) return undefined as unknown as T;
      try { return JSON.parse(text) as T; } catch {
        throw new ApiError("响应 JSON 解析失败", res.status);
      }
    } catch (e) {
      if (e instanceof ApiError) throw e;
      if ((e as Error).name === "AbortError") throw new ApiError("请求超时", 0);
      throw new ApiError("网络连接异常，请稍后重试", 0);
    } finally {
      clearTimeout(timer);
    }
  }
}
