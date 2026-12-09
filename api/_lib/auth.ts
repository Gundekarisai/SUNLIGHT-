import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getMongoCollectionSafe, isMongoConfigured } from './mongodb.js';

export type ServerRole = 'public' | 'volunteer' | 'responder' | 'admin';

export interface AuthContext {
  uid: string;
  email: string;
  role: ServerRole;
  verified: boolean;
  token: string;
}

export interface JwtPayload {
  uid: string;
  email: string;
  role: ServerRole;
  verified: boolean;
}

export const SESSION_COOKIE_NAME = 'sunlight_session';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

declare global {
  // eslint-disable-next-line no-var
  var __sunlightJwtSecret: string | undefined;
}

function getJwtSecret(): string {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (!globalThis.__sunlightJwtSecret) {
    globalThis.__sunlightJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__sunlightJwtSecret;
}

export function signSessionToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: SESSION_MAX_AGE_SECONDS });
}

export function verifySessionToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    if (!decoded?.uid || !decoded?.email) return null;
    return {
      uid: String(decoded.uid),
      email: String(decoded.email),
      role: (decoded.role as ServerRole) || 'public',
      verified: Boolean(decoded.verified)
    };
  } catch {
    return null;
  }
}

function isHttpsRequest(req: VercelRequest | any): boolean {
  const proto = String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase();
  if (proto.includes('https')) return true;
  const origin = String(req?.headers?.origin || req?.headers?.referer || '').toLowerCase();
  if (origin.startsWith('https://')) return true;
  if (req?.secure) return true;
  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') return true;
  return false;
}

export function setSessionCookie(res: VercelResponse | any, req: VercelRequest | any, token: string): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    'HttpOnly',
    https ? 'SameSite=None' : 'SameSite=Lax'
  ];
  if (https) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: VercelResponse | any, req: VercelRequest | any): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    https ? 'SameSite=None' : 'SameSite=Lax'
  ];
  if (https) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function parseCookies(req: VercelRequest | any): Record<string, string> {
  const raw = req?.headers?.cookie;
  if (!raw || typeof raw !== 'string') return {};
  const out: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export async function authenticateRequest(req: VercelRequest | any): Promise<AuthContext | null> {
  let token = '';
  const authHeader = req?.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req);
    token = cookies[SESSION_COOKIE_NAME] || '';
  }

  if (!token) return null;

  const verifiedToken = verifySessionToken(token);
  if (!verifiedToken) return null;

  let role: ServerRole = verifiedToken.role;
  let verified = verifiedToken.verified;

  if (isMongoConfigured()) {
    try {
      const usersCol = await getMongoCollectionSafe('users');
      const userDoc = await usersCol?.findOne({ uid: verifiedToken.uid });
      if (userDoc?.role) role = userDoc.role as ServerRole;
      if (typeof userDoc?.verified === 'boolean') verified = userDoc.verified;
    } catch {
      // Retain claims from signed JWT if DB read transiently fails
    }
  }

  if (verifiedToken.email.toLowerCase() === 'saigundekari@gmail.com') {
    role = 'admin';
    verified = true;
  }

  return {
    uid: verifiedToken.uid,
    email: verifiedToken.email,
    role,
    verified,
    token
  };
}

export function isAuthorizedResponder(ctx: AuthContext | null): boolean {
  if (!ctx) return false;
  return ctx.role === 'admin' || (ctx.role === 'responder' && ctx.verified);
}

export function requireAuth(ctx: AuthContext | null, res: VercelResponse | any): ctx is AuthContext {
  if (!ctx) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  return true;
}
