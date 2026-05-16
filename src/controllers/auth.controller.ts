import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { registerSchema, loginSchema, googleAuthSchema } from '../validators/auth.validator';
import { User } from '../models/user.model';
import { ZodError } from 'zod';

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const result = await authService.registerUser(validatedData);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    if (error instanceof ZodError) {
      const err: any = new Error(error.issues.map(e => e.message).join(', '));
      err.statusCode = 400;
      return next(err);
    }
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const result = await authService.loginUser(validatedData);
    res.json({ success: true, data: result });
  } catch (error) {
    if (error instanceof ZodError) {
      const err: any = new Error(error.issues.map(e => e.message).join(', '));
      err.statusCode = 400;
      return next(err);
    }
    next(error);
  }
};

export const googleAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = googleAuthSchema.parse(req.body);
    const result = await authService.googleLogin(validatedData);
    res.json({ success: true, data: result });
  } catch (error) {
    if (error instanceof ZodError) {
      const err: any = new Error(error.issues.map(e => e.message).join(', '));
      err.statusCode = 400;
      return next(err);
    }
    next(error);
  }
};

export const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      const err: any = new Error('Unauthorized');
      err.statusCode = 401;
      return next(err);
    }

    const user = await User.findById(userId).select('-passwordHash');
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      return next(err);
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};
