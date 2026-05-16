import { Request, Response, NextFunction } from 'express';

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'admin') {
    const err: any = new Error('Forbidden: Admin access required');
    err.statusCode = 403;
    return next(err);
  }
  next();
};
