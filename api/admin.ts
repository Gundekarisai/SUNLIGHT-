import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, isAuthorizedResponder, requireAuth } from './_lib/auth.js';
import { getMongoCollection, getMongoCollectionSafe, isMongoConfigured, serializeMongoDoc } from './_lib/mongodb.js';

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  const ctx = await authenticateRequest(req);
  if (!requireAuth(ctx, res)) return;
  const mongoReady = isMongoConfigured();

  try {
    if (req.method === 'GET') {
      if (ctx.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator privileges required' });
      }
      if (!mongoReady) return res.status(200).json({ users: [], auditLogs: [] });

      const [usersCol, logsCol] = await Promise.all([
        getMongoCollectionSafe('users'),
        getMongoCollectionSafe('auditLogs')
      ]);
      const [usersRaw, logsRaw] = await Promise.all([
        usersCol?.find({}, { projection: { passwordHash: 0 } }).limit(150).toArray() || [],
        logsCol?.find({}).sort({ timestamp: -1 }).limit(150).toArray() || []
      ]);
      return res.status(200).json({
        users: usersRaw.map((u) => serializeMongoDoc(u)),
        auditLogs: logsRaw.map((l) => serializeMongoDoc(l))
      });
    }

    if (req.method === 'POST' && req.body?.action === 'log-restricted-access') {
      if (!isAuthorizedResponder(ctx)) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      const entry = {
        id: `log-${Date.now()}`,
        actorId: ctx.uid,
        actorEmail: ctx.email,
        action: 'VIEW_RESTRICTED_RECOVERY',
        targetId: String(req.body?.caseId || 'REGISTRY').slice(0, 128),
        timestamp: new Date().toISOString()
      };
      if (mongoReady) {
        const logsCol = await getMongoCollection('auditLogs');
        await logsCol?.insertOne(entry);
        return res.status(201).json({ logged: true });
      }
      return res.status(201).json({ logged: false });
    }

    if (ctx.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator privileges required' });
    }

    if (req.method === 'PATCH' && req.body?.action === 'verify-responder') {
      const targetUid = String(req.body?.uid || '');
      const role = req.body?.role;
      if (!targetUid || !['public', 'volunteer', 'responder', 'admin'].includes(role)) {
        return res.status(400).json({ error: 'Invalid user ID or role' });
      }
      const verified = Boolean(req.body?.verified);
      const logEntry = {
        id: `log-${Date.now()}`,
        actorId: ctx.uid,
        actorEmail: ctx.email,
        action: `SET_ROLE_${String(role).toUpperCase()}_VERIFIED_${verified}`,
        targetId: targetUid,
        timestamp: new Date().toISOString()
      };

      if (mongoReady) {
        const [usersCol, logsCol] = await Promise.all([
          getMongoCollection('users'),
          getMongoCollection('auditLogs')
        ]);
        await usersCol?.updateOne(
          { uid: targetUid },
          { $set: { role, verified, updatedAt: new Date().toISOString() } }
        );
        await logsCol?.insertOne(logEntry);
        return res.status(200).json({ uid: targetUid, role, verified });
      }

      return res.status(503).json({ error: 'MongoDB Atlas is not configured (MONGODB_URI missing)' });
    }

    return res.status(400).json({ error: 'Unsupported admin action' });
  } catch (err: any) {
    const name = String(err?.name || '');
    const msg = String(err?.message || '');
    if (name.includes('Mongo') || msg.includes('tlsv1') || msg.includes('SSL') || msg.includes('Server selection')) {
      return res.status(503).json({ error: 'MongoDB Atlas temporarily unreachable' });
    }
    console.error('Admin API error:', err?.message || err);
    return res.status(500).json({ error: 'Admin operation failed' });
  }
}
