import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { JwtUser } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'change-me';

export function authRequired(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing authorization token' });
  }

  const token = header.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtUser;
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}
