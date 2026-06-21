import type { Request, Response, NextFunction } from "express";

/** 包裹 async 路由处理函数，自动捕获异常并传递给 error_handler */
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
