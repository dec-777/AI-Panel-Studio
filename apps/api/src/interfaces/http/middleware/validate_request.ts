import type { Request, Response, NextFunction } from "express";

/** 请求体 Schema 校验中间件工厂 */
export function validateRequestBody(schema: { parse: (data: unknown) => any }) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (e: any) {
      res.status(400).json({ error: e?.message ?? "请求参数不合法" });
    }
  };
}
