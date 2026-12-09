import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { authenticateRequest, isAuthorizedResponder, requireAuth } from './_lib/auth.js';
import {
  getMongoCollection,
  getMongoCollectionSafe,
  isMongoConfigured,
  sanitizeMongoInput,
  serializeMongoDoc
} from './_lib/mongodb.js';

const ALLOWED_COLLECTIONS = new Set([
  'missingPersons',
  'foundPersons',
  'lostAssets',
  'foundAssets',
  'responseTasks',
  'restrictedRecoveryCases',
  'disasters',
  'volunteers',
  'potentialMatches',
  'users'
]);

const PUBLIC_CREATABLE = new Set([
  'missingPersons',
  'foundPersons',
  'lostAssets',
  'foundAssets',
  'volunteers',
  'potentialMatches'
]);

function sanitizePublicRecord(doc: Record<string, any>) {
  const { reporterPhone, reporterEmail, privateContact, ...safe } = doc;
  return safe;
}

function buildIdFilter(id: string): Record<string, any> {
  if (ObjectId.isValid(id) && /^[a-f0-9]{24}$/i.test(id)) {
    return { $or: [{ id }, { _id: new ObjectId(id) }] };
  }
  return { id };
}

function validateReportPayload(collection: string, raw: Record<string, any>): string | null {
  if (!raw || typeof raw !== 'object') return 'Invalid report payload';
  if (collection === 'missingPersons') {
    if (!String(raw.fullName || '').trim()) return 'Full name is required';
    if (!String(raw.lastKnownLocation || '').trim()) return 'Last known location is required';
  }
  if (collection === 'foundPersons') {
    if (!String(raw.rescueLocation || '').trim() && !String(raw.hospitalOrShelter || '').trim()) {
      return 'Rescue location or shelter is required';
    }
  }
  if (collection === 'lostAssets' || collection === 'foundAssets') {
    if (!String(raw.title || '').trim()) return 'Asset title is required';
    if (!String(raw.location || '').trim()) return 'Location is required';
  }
  return null;
}

async function findRecentDuplicate(
  collection: string,
  col: any,
  data: Record<string, any>
): Promise<Record<string, any> | null> {
  if (data.caseId) {
    const byCase = await col.findOne({ caseId: String(data.caseId) });
    if (byCase) return serializeMongoDoc(byCase);
  }
  const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  if (collection === 'missingPersons' && data.fullName && data.lastKnownLocation) {
    const match = await col.findOne({
      fullName: String(data.fullName),
      lastKnownLocation: String(data.lastKnownLocation),
      disasterId: String(data.disasterId || ''),
      createdAt: { $gte: tenMinsAgo }
    });
    if (match) return serializeMongoDoc(match);
  }
  if ((collection === 'lostAssets' || collection === 'foundAssets') && data.title && data.location) {
    const query: Record<string, any> = {
      title: String(data.title),
      location: String(data.location),
      createdAt: { $gte: tenMinsAgo }
    };
    if (data.registrationNumber) query.registrationNumber = String(data.registrationNumber);
    const match = await col.findOne(query);
    if (match) return serializeMongoDoc(match);
  }
  if (collection === 'foundPersons' && data.rescueLocation && data.clothing) {
    const match = await col.findOne({
      rescueLocation: String(data.rescueLocation),
      clothing: String(data.clothing),
      createdAt: { $gte: tenMinsAgo }
    });
    if (match) return serializeMongoDoc(match);
  }
  return null;
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  const ctx = await authenticateRequest(req);
  const authorized = isAuthorizedResponder(ctx);
  const mongoReady = isMongoConfigured();

  if (req.method === 'GET') {
    const collection = String(req.query?.collection || 'all');

    try {
      if (collection === 'all') {
        if (mongoReady) {
          const [mCol, fCol, laCol, faCol, dCol, vCol, tCol, pmCol] = await Promise.all([
            getMongoCollectionSafe('missingPersons'),
            getMongoCollectionSafe('foundPersons'),
            getMongoCollectionSafe('lostAssets'),
            getMongoCollectionSafe('foundAssets'),
            getMongoCollectionSafe('disasters'),
            getMongoCollectionSafe('volunteers'),
            getMongoCollectionSafe('responseTasks'),
            getMongoCollectionSafe('potentialMatches')
          ]);
          if (mCol && fCol && laCol && faCol && dCol) {
            const matchFilter = authorized ? {} : { restricted: { $ne: true } };

          const [mDocs, fDocs, laDocs, faDocs, dDocs, vDocs, tDocs, pmDocs] = await Promise.all([
            mCol?.find({}).sort({ createdAt: -1 }).limit(120).toArray() || [],
            fCol?.find({}).sort({ createdAt: -1 }).limit(120).toArray() || [],
            laCol?.find({}).sort({ createdAt: -1 }).limit(120).toArray() || [],
            faCol?.find({}).sort({ createdAt: -1 }).limit(120).toArray() || [],
            dCol?.find({}).sort({ startDate: -1 }).limit(50).toArray() || [],
            vCol?.find({}).limit(100).toArray() || [],
            authorized || ctx
              ? tCol?.find(authorized ? {} : { assignedTo: ctx!.uid }).sort({ createdAt: -1 }).limit(80).toArray() || []
              : Promise.resolve([]),
            pmCol?.find(matchFilter).sort({ score: -1 }).limit(120).toArray() || []
          ]);

            let restrictedDocs: Record<string, any>[] = [];
            if (authorized) {
              const rcCol = await getMongoCollectionSafe('restrictedRecoveryCases');
              const rcRaw = (await rcCol?.find({}).sort({ createdAt: -1 }).limit(100).toArray()) || [];
              restrictedDocs = rcRaw.map((d) => serializeMongoDoc(d)!);
            }

            return res.status(200).json({
              configured: true,
              source: 'mongodb',
              missingPersons: mDocs.map((d) => sanitizePublicRecord(serializeMongoDoc(d)!)),
              foundPersons: fDocs.map((d) => sanitizePublicRecord(serializeMongoDoc(d)!)),
              lostAssets: laDocs.map((d) => sanitizePublicRecord(serializeMongoDoc(d)!)),
              foundAssets: faDocs.map((d) => sanitizePublicRecord(serializeMongoDoc(d)!)),
              disasters: dDocs.map((d) => serializeMongoDoc(d)!),
              volunteers: vDocs.map((d) => serializeMongoDoc(d)!),
              responseTasks: tDocs.map((d) => serializeMongoDoc(d)!),
              potentialMatches: pmDocs.map((d) => serializeMongoDoc(d)!),
              restrictedRecoveryCases: restrictedDocs
            });
          }
        }

        return res.status(200).json({
          configured: false,
          source: 'unconfigured',
          missingPersons: [],
          foundPersons: [],
          lostAssets: [],
          foundAssets: [],
          disasters: []
        });
      }

      if (!ALLOWED_COLLECTIONS.has(collection)) {
        return res.status(400).json({ error: 'Invalid report collection' });
      }
      if (collection === 'restrictedRecoveryCases' && !authorized) {
        return res.status(403).json({ error: 'Restricted recovery access requires verified responder or admin role' });
      }
      if (collection === 'users' && ctx?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator privileges required' });
      }

      if (mongoReady) {
        const col = await getMongoCollectionSafe(collection);
        if (col) {
          const queryFilter: Record<string, any> = {};
          if (req.query?.status && req.query.status !== 'All') queryFilter.status = String(req.query.status);
          if (req.query?.disasterId && req.query.disasterId !== 'All') {
            queryFilter.disasterId = String(req.query.disasterId);
          }
          if (collection === 'potentialMatches' && !authorized) queryFilter.restricted = { $ne: true };
          const limitNum = Math.min(200, Math.max(1, Number(req.query?.limit) || 100));
          const docs = (await col.find(queryFilter).sort({ createdAt: -1 }).limit(limitNum).toArray()) || [];
          return res.status(200).json({
            items: docs.map((d) => sanitizePublicRecord(serializeMongoDoc(d)!))
          });
        }
      }

      return res.status(200).json({ items: [] });
    } catch (err) {
      console.error('GET /api/reports error:', err);
      return res.status(500).json({ error: 'Failed to fetch reports' });
    }
  }

  const collection = String(req.body?.collection || req.query?.collection || '');
  if (!ALLOWED_COLLECTIONS.has(collection)) {
    return res.status(400).json({ error: 'Invalid report collection' });
  }

  if (collection === 'restrictedRecoveryCases' && !authorized) {
    return res.status(403).json({ error: 'Restricted recovery access requires verified responder or admin role' });
  }
  if (collection === 'disasters' && ctx?.role !== 'admin') {
    return res.status(403).json({ error: 'Only administrators can create or modify disaster events' });
  }

  try {
    if (req.method === 'POST') {
      if (!PUBLIC_CREATABLE.has(collection) && !requireAuth(ctx, res)) return;
      if (collection === 'responseTasks' && !authorized) {
        return res.status(403).json({ error: 'Only authorized responders or admins can assign response tasks' });
      }

      const rawData = sanitizeMongoInput((req.body?.data || {}) as Record<string, any>);
      const validationErr = validateReportPayload(collection, rawData);
      if (validationErr) {
        return res.status(400).json({ error: validationErr });
      }

      const now = new Date().toISOString();
      const { reporterPhone, reporterEmail, privateContact, ...publicFields } = rawData;

      // Prevent self-escalation when syncing user profiles
      if (collection === 'users') {
        if (!ctx) return res.status(401).json({ error: 'Authentication required' });
        const safeUser = {
          uid: ctx.uid,
          name: String(publicFields.name || ctx.email.split('@')[0] || 'User').slice(0, 100),
          email: ctx.email,
          role: ctx.email.toLowerCase() === 'saigundekari@gmail.com' ? 'admin' : 'public',
          verified: ctx.email.toLowerCase() === 'saigundekari@gmail.com',
          updatedAt: now
        };
        if (mongoReady) {
          const usersCol = await getMongoCollection('users');
          await usersCol?.updateOne(
            { uid: ctx.uid },
            { $set: { name: safeUser.name, email: safeUser.email, updatedAt: now }, $setOnInsert: { ...safeUser, createdAt: now } },
            { upsert: true }
          );
          const stored = await usersCol?.findOne({ uid: ctx.uid }, { projection: { passwordHash: 0 } });
          return res.status(200).json(serializeMongoDoc(stored || null));
        }
        return res.status(200).json(safeUser);
      }

      if (mongoReady) {
        const col = await getMongoCollection(collection);
        if (!col) return res.status(500).json({ error: 'Database collection unavailable' });

        const duplicate = await findRecentDuplicate(collection, col, publicFields);
        if (duplicate) {
          return res.status(409).json({
            error: 'Duplicate report detected for the same case or details submitted recently.',
            duplicate: true,
            existing: sanitizePublicRecord(duplicate)
          });
        }

        const generatedId = String(publicFields.id || `${collection.slice(0, 3)}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
        const docToInsert: Record<string, any> = {
          ...publicFields,
          id: generatedId,
          createdBy: ctx?.uid || 'public-web',
          createdAt: publicFields.createdAt || now,
          updatedAt: now,
          isDemo: false
        };

        await col.insertOne(docToInsert);

        // Store private contact separately, never in public collections
        if ((reporterPhone || reporterEmail || privateContact) && (collection === 'missingPersons' || collection === 'lostAssets')) {
          const privCol = await getMongoCollection('privateContacts');
          await privCol?.insertOne({
            parentCollection: collection,
            parentId: generatedId,
            caseId: docToInsert.caseId,
            createdBy: ctx?.uid || 'public-web',
            reporterPhone: reporterPhone ? String(reporterPhone).slice(0, 40) : undefined,
            reporterEmail: reporterEmail ? String(reporterEmail).slice(0, 120) : undefined,
            privateContact: privateContact ? String(privateContact).slice(0, 120) : undefined,
            updatedAt: now
          });
        }

        if (collection === 'restrictedRecoveryCases' && ctx) {
          const auditCol = await getMongoCollection('auditLogs');
          await auditCol?.insertOne({
            id: `log-${Date.now()}`,
            actorId: ctx.uid,
            actorEmail: ctx.email,
            action: 'CREATE_RESTRICTED_CASE',
            targetId: String(docToInsert.caseId || generatedId),
            timestamp: now
          });
        }

        return res.status(201).json(sanitizePublicRecord(docToInsert));
      }

      return res.status(503).json({ error: 'MongoDB Atlas is not configured (MONGODB_URI missing)' });
    }

    if (req.method === 'PATCH') {
      if (!requireAuth(ctx, res)) return;
      const id = String(req.body?.id || req.query?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Missing report id' });

      const rawUpdates = sanitizeMongoInput((req.body?.updates || {}) as Record<string, any>);
      const { createdBy: _cb, createdAt: _ca, id: _id, reporterPhone: _rp, reporterEmail: _re, privateContact: _pc, ...safeUpdates } =
        rawUpdates;
      const updates = { ...safeUpdates, updatedAt: new Date().toISOString() };

      if (mongoReady) {
        const col = await getMongoCollection(collection);
        const existing = await col?.findOne(buildIdFilter(id));
        if (!existing) return res.status(404).json({ error: 'Report not found' });

        const isOwner = existing.createdBy && existing.createdBy !== 'public-web' && existing.createdBy === ctx.uid;
        if (!authorized && !isOwner) {
          return res.status(403).json({ error: 'You are not authorized to modify this report' });
        }
        if (!authorized && ('status' in safeUpdates || 'verificationStatus' in safeUpdates) && collection !== 'responseTasks') {
          return res.status(403).json({ error: 'Only verified responders or administrators can change verification status' });
        }

        await col?.updateOne(buildIdFilter(id), { $set: updates });
        const updated = await col?.findOne(buildIdFilter(id));
        return res.status(200).json(sanitizePublicRecord(serializeMongoDoc(updated || null) || {}));
      }

      return res.status(503).json({ error: 'MongoDB Atlas is not configured (MONGODB_URI missing)' });
    }

    if (req.method === 'DELETE') {
      if (!requireAuth(ctx, res)) return;
      const id = String(req.query?.id || req.body?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Missing report id' });

      if (!mongoReady) {
        return res.status(503).json({ error: 'Report deletion requires MongoDB Atlas configuration' });
      }

      const col = await getMongoCollection(collection);
      const existing = await col?.findOne(buildIdFilter(id));
      if (!existing) return res.status(404).json({ error: 'Report not found' });

      const isOwner = existing.createdBy && existing.createdBy !== 'public-web' && existing.createdBy === ctx.uid;
      if (!authorized && ctx.role !== 'admin' && !isOwner) {
        return res.status(403).json({ error: 'Unauthorized: only the report creator, verified responder, or admin can delete' });
      }

      await col?.deleteOne(buildIdFilter(id));
      const privCol = await getMongoCollection('privateContacts');
      await privCol?.deleteMany({ parentId: existing.id || id });

      const auditCol = await getMongoCollection('auditLogs');
      await auditCol?.insertOne({
        id: `log-${Date.now()}`,
        actorId: ctx.uid,
        actorEmail: ctx.email,
        action: `DELETE_${collection.toUpperCase()}`,
        targetId: String(existing.caseId || existing.id || id),
        timestamp: new Date().toISOString()
      });

      return res.status(200).json({ deleted: true, id: existing.id || id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Duplicate case identifier detected', duplicate: true });
    }
    const name = String(err?.name || '');
    const msg = String(err?.message || '');
    if (name.includes('Mongo') || msg.includes('tlsv1') || msg.includes('SSL') || msg.includes('Server selection')) {
      return res.status(503).json({ error: 'MongoDB Atlas temporarily unreachable' });
    }
    console.error('Reports API error:', err?.message || err);
    return res.status(500).json({ error: 'Failed to process report' });
  }
}
