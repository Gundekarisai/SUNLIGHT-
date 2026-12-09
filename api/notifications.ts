import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, isAuthorizedResponder, requireAuth } from './_lib/auth.js';
import {
  getMongoCollection,
  getMongoCollectionSafe,
  isMongoConfigured,
  sanitizeMongoInput,
  serializeMongoDoc
} from './_lib/mongodb.js';

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  const ctx = await authenticateRequest(req);
  const mongoReady = isMongoConfigured();

  try {
    if (req.method === 'GET') {
      if (!mongoReady) {
        return res.status(200).json({ items: [] });
      }
      const authorized = isAuthorizedResponder(ctx);
      const allowedTargets = ctx
        ? authorized
          ? [ctx.uid, 'ALL', 'RESPONDERS']
          : [ctx.uid, 'ALL']
        : ['ALL'];
      const col = await getMongoCollectionSafe('notifications');
      const docs = col
        ? (await col.find({ userId: { $in: allowedTargets } }).sort({ createdAt: -1 }).limit(60).toArray()) || []
        : [];
      return res.status(200).json({ items: docs.map((d) => serializeMongoDoc(d)) });
    }

    if (!requireAuth(ctx, res)) return;

    if (req.method === 'POST') {
      if (req.body?.broadcast && ctx.role !== 'admin') {
        return res.status(403).json({ error: 'Only administrators can send emergency broadcasts' });
      }
      const body = sanitizeMongoInput((req.body || {}) as Record<string, any>);
      const payload = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        userId: body.broadcast ? 'ALL' : String(body.userId || ctx.uid),
        title: String(body.title || 'Case Update').slice(0, 160),
        message: String(body.message || '').slice(0, 500),
        caseId: String(body.caseId || '').slice(0, 64),
        route: String(body.route || '/notifications').slice(0, 120),
        type: String(body.type || 'status'),
        read: false,
        createdAt: new Date().toISOString()
      };

      if (mongoReady) {
        const col = await getMongoCollection('notifications');
        await col?.insertOne(payload);
        return res.status(201).json(payload);
      }

      return res.status(503).json({ error: 'MongoDB Atlas is not configured (MONGODB_URI missing)' });
    }

    if (req.method === 'PATCH') {
      const id = String(req.body?.id || '');
      if (!id) return res.status(400).json({ error: 'Notification ID required' });

      if (mongoReady) {
        const col = await getMongoCollection('notifications');
        const existing = await col?.findOne({ id });
        if (!existing) return res.status(404).json({ error: 'Notification not found' });
        if (existing.userId !== ctx.uid && existing.userId !== 'ALL' && ctx.role !== 'admin') {
          return res.status(403).json({ error: 'Cannot modify notification belonging to another user' });
        }
        await col?.updateOne({ id }, { $set: { read: true } });
        return res.status(200).json({ ...serializeMongoDoc(existing), read: true });
      }

      return res.status(503).json({ error: 'MongoDB Atlas is not configured (MONGODB_URI missing)' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    const name = String(err?.name || '');
    const msg = String(err?.message || '');
    if (name.includes('Mongo') || msg.includes('tlsv1') || msg.includes('SSL') || msg.includes('Server selection')) {
      return res.status(503).json({ error: 'MongoDB Atlas temporarily unreachable' });
    }
    console.error('Notifications API error:', err?.message || err);
    return res.status(500).json({ error: 'Notification service failed' });
  }
}
