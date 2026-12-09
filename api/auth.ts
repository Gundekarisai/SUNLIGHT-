import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  authenticateRequest,
  clearSessionCookie,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  type ServerRole
} from './_lib/auth.js';
import {
  getMongoCollection,
  getMongoCollectionSafe,
  isMongoConfigured,
  sanitizeMongoInput
} from './_lib/mongodb.js';

function toPublicUser(doc: Record<string, any>) {
  const { _id, passwordHash, ...safe } = doc;
  return safe;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (req.method === 'GET') {
    const ctx = await authenticateRequest(req);
    if (!ctx) {
      return res.status(200).json({ user: null });
    }

    if (isMongoConfigured()) {
      try {
        const usersCol = await getMongoCollectionSafe('users');
        const userDoc = await usersCol?.findOne({ uid: ctx.uid }, { projection: { passwordHash: 0 } });
        if (userDoc) {
          return res.status(200).json({ user: toPublicUser(userDoc) });
        }
      } catch (err: any) {
        console.warn('GET /api/auth DB lookup skipped:', err?.message || err);
      }
    }

    return res.status(200).json({
      user: {
        uid: ctx.uid,
        name: ctx.email.split('@')[0] || 'User',
        email: ctx.email,
        role: ctx.role,
        verified: ctx.verified,
        createdAt: new Date().toISOString()
      }
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = sanitizeMongoInput((req.body || {}) as Record<string, any>);
  const action = String(body.action || '');

  if (action === 'logout') {
    clearSessionCookie(res, req);
    return res.status(200).json({ loggedOut: true });
  }

  if (!isMongoConfigured()) {
    return res.status(503).json({
      error: 'MongoDB Atlas is not configured (MONGODB_URI is missing).'
    });
  }

  try {
    const usersCol = await getMongoCollection('users');
    if (!usersCol) {
      return res.status(503).json({ error: 'Database unavailable' });
    }

    if (action === 'register') {
      const name = String(body.name || '').trim().slice(0, 100);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 150);
      const password = String(req.body?.password || '');

      if (!name) return res.status(400).json({ error: 'Full name is required.' });
      if (!isValidEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
      if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      }

      const existing = await usersCol.findOne({ email });
      if (existing) {
        return res.status(409).json({
          error: 'An account with this email already exists. Please sign in instead.'
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const now = new Date().toISOString();
      const uid = `usr_${crypto.randomUUID()}`;
      const isBootAdmin = email === 'saigundekari@gmail.com';
      const role: ServerRole = isBootAdmin ? 'admin' : 'public';
      const verified = isBootAdmin;

      const userDoc = {
        uid,
        name,
        email,
        passwordHash,
        role,
        verified,
        createdAt: now,
        updatedAt: now
      };

      await usersCol.insertOne(userDoc);

      const token = signSessionToken({ uid, email, role, verified });
      setSessionCookie(res, req, token);

      return res.status(201).json({
        user: toPublicUser(userDoc),
        message: 'Account created successfully.'
      });
    }

    if (action === 'login') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!isValidEmail(email) || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const userDoc = await usersCol.findOne({ email });
      if (!userDoc || typeof userDoc.passwordHash !== 'string') {
        return res.status(401).json({ error: 'Incorrect email or password.' });
      }

      const passwordMatches = await bcrypt.compare(password, userDoc.passwordHash);
      if (!passwordMatches) {
        return res.status(401).json({ error: 'Incorrect email or password.' });
      }

      const role: ServerRole =
        email === 'saigundekari@gmail.com' ? 'admin' : (userDoc.role as ServerRole) || 'public';
      const verified = email === 'saigundekari@gmail.com' ? true : Boolean(userDoc.verified);

      const token = signSessionToken({
        uid: String(userDoc.uid),
        email,
        role,
        verified
      });
      setSessionCookie(res, req, token);

      return res.status(200).json({
        user: { ...toPublicUser(userDoc), role, verified },
        message: 'Signed in successfully.'
      });
    }

    if (action === 'update-profile') {
      const ctx = await authenticateRequest(req);
      if (!requireAuth(ctx, res)) return;

      const allowedUpdates: Record<string, any> = {
        updatedAt: new Date().toISOString()
      };
      if (typeof body.name === 'string' && body.name.trim()) allowedUpdates.name = body.name.trim().slice(0, 100);
      if (typeof body.phone === 'string') allowedUpdates.phone = body.phone.trim().slice(0, 40);
      if (typeof body.location === 'string') allowedUpdates.location = body.location.trim().slice(0, 120);
      if (typeof body.organization === 'string') allowedUpdates.organization = body.organization.trim().slice(0, 120);
      if (typeof body.language === 'string') allowedUpdates.language = body.language.slice(0, 10);

      await usersCol.updateOne({ uid: ctx.uid }, { $set: allowedUpdates });
      const updated = await usersCol.findOne({ uid: ctx.uid });
      return res.status(200).json({ user: updated ? toPublicUser(updated) : null });
    }

    return res.status(400).json({ error: 'Unsupported auth action' });
  } catch (err: any) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const msg = String(err?.message || '');
    const name = String(err?.name || '');
    if (
      name.includes('Mongo') ||
      msg.includes('Server selection') ||
      msg.includes('timed out') ||
      msg.includes('ECONNREFUSED') ||
      msg.includes('tlsv1') ||
      msg.includes('SSL')
    ) {
      return res.status(503).json({
        error: 'Unable to reach MongoDB Atlas (TLS/network rejected). Ensure the cluster is active and 0.0.0.0/0 is allowed in Atlas Network Access.'
      });
    }
    console.error('Auth API error:', err?.message || err);
    return res.status(500).json({ error: 'Authentication service failed.' });
  }
}
