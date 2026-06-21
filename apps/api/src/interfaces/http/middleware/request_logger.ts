import type { Request, Response, NextFunction } from "express";

/** 请求日志中间件 */
export function requestLogger(req: Request, _res: Response, next: NextFunction) {
  const start = Date.now();
  _res.on("finish", () => {
    console.log(`[${req.method}] ${req.path} → ${_res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
}
