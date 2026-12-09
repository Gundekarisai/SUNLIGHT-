import fs from 'fs';
import path from 'path';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export type ServerRole = 'public' | 'volunteer' | 'responder' | 'admin';

export interface AuthContext {
  uid: string;
  email: string;
  emailVerified: boolean;
  token: string;
  role: ServerRole;
  verified: boolean;
}

interface FirebaseAppletConfig {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

let cachedConfig: FirebaseAppletConfig | null = null;

export function getFirebaseServerConfig(): FirebaseAppletConfig {
  if (cachedConfig) return cachedConfig;

  let fileConfig: FirebaseAppletConfig = {};
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseAppletConfig;
    }
  } catch {
    fileConfig = {};
  }

  cachedConfig = {
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || fileConfig.projectId || '',
    apiKey: process.env.VITE_FIREBASE_API_KEY || fileConfig.apiKey || '',
    firestoreDatabaseId: process.env.VITE_FIREBASE_DATABASE_ID || fileConfig.firestoreDatabaseId || '(default)'
  };
  return cachedConfig;
}

function unwrapFirestoreValue(val: any): any {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(unwrapFirestoreValue);
  if ('mapValue' in val) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = unwrapFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

export function unwrapFirestoreDoc(doc: any): Record<string, any> {
  const out: Record<string, any> = {};
  if (doc?.name) {
    const parts = String(doc.name).split('/');
    out.id = parts[parts.length - 1];
  }
  for (const [k, v] of Object.entries(doc?.fields || {})) {
    out[k] = unwrapFirestoreValue(v);
  }
  return out;
}

export async function authenticateRequest(req: VercelRequest | any): Promise<AuthContext | null> {
  const header = req.headers?.authorization;
  if (!header || typeof header !== 'string' || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  if (!token) return null;

  const cfg = getFirebaseServerConfig();
  if (!cfg.apiKey || !cfg.projectId) return null;

  try {
    // Verify Firebase ID token directly via Google Identity Toolkit
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token })
      }
    );
    if (!lookupRes.ok) return null;
    const lookupJson = (await lookupRes.json()) as any;
    const userRecord = lookupJson?.users?.[0];
    if (!userRecord?.localId) return null;

    const uid = String(userRecord.localId);
    const email = String(userRecord.email || '');
    const emailVerified = Boolean(userRecord.emailVerified);

    let role: ServerRole = 'public';
    let verified = false;

    try {
      const { getMongoCollection, isMongoConfigured } = await import('./mongodb.js');
      if (isMongoConfigured()) {
        const usersCol = await getMongoCollection('users');
        const userDoc = await usersCol?.findOne({ uid });
        if (userDoc?.role) role = userDoc.role as ServerRole;
        if (typeof userDoc?.verified === 'boolean') verified = userDoc.verified;
      }
    } catch {
      // Fall back cleanly to Firestore lookup
    }

    if (role === 'public' && !verified) {
      // Fetch trusted user role from Firestore using caller's verified token (enforces firestore.rules)
      const dbId = cfg.firestoreDatabaseId || '(default)';
      const userDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(dbId)}/documents/users/${encodeURIComponent(uid)}`;
      const docRes = await fetch(userDocUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (docRes.ok) {
        const docJson = await docRes.json();
        const parsed = unwrapFirestoreDoc(docJson);
        if (parsed.role) role = parsed.role as ServerRole;
        verified = Boolean(parsed.verified);
      }
    }

    if (email === 'saigundekari@gmail.com' && emailVerified) {
      role = 'admin';
      verified = true;
    }

    return { uid, email, emailVerified, token, role, verified };
  } catch {
    return null;
  }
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
