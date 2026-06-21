import type { Request, Response, NextFunction } from "express";

/** 统一错误处理中间件 */
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = mapErrorToStatus(err);
  const message = err.message ?? "服务器内部错误";
  if (status >= 500) console.error(`[ERROR] ${message}`, err.stack?.slice(0, 200));
  res.status(status).json({ error: message });
}

function mapErrorToStatus(err: any): number {
  const msg: string = err.message ?? "";
  if (msg.includes("话题") || msg.includes("专家")) return 400;
  if (msg.includes("不存在")) return 404;
  if (msg.includes("不完整") || msg.includes("阵容")) return 409;
  if (msg.includes("Schema") || msg.includes("JSON") || msg.includes("非 JSON")) return 422;
  if (msg.includes("LLM") || msg.includes("模型")) return 502;
  return 500;
}
