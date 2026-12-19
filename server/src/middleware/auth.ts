import type { Request, Response, NextFunction } from 'express';
import { getAdminAuth } from '../config/firebase.js';
import { getDemoShopId } from '../services/store.js';

export interface AuthContext {
  uid: string;
  shopId: string;
  isDemo: boolean;
}

declare global {
  namespace Express {
    interface Request {
      authContext?: AuthContext;
    }
  }
}

/**
 * Verifies Firebase ID Token when present and Firebase Admin is configured.
 * Falls back to an isolated demo session when running locally without Firebase credentials
 * so beginners can explore DukaanSahayak AI immediately.
 */
export async function attachAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const adminAuth = getAdminAuth();

  if (header?.startsWith('Bearer ') && adminAuth) {
    try {
      const token = header.slice(7);
      const decoded = await adminAuth.verifyIdToken(token);
      req.authContext = {
        uid: decoded.uid,
        shopId: `shop-${decoded.uid}`,
        isDemo: false,
      };
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
  }

  req.authContext = {
    uid: 'demo-user',
    shopId: getDemoShopId(),
    isDemo: true,
  };
  return next();
}
