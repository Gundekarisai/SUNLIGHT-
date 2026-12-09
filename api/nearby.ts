import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from './_lib/auth.js';
import { listCollectionRest } from './_lib/firestoreRest.js';
import { getMongoCollection, isMongoConfigured, serializeMongoDoc } from './_lib/mongodb.js';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sanitizePublic(doc: Record<string, any>) {
  const { reporterPhone, reporterEmail, privateContact, ...safe } = doc;
  return safe;
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const lat = req.query?.lat !== undefined ? Number(req.query.lat) : undefined;
  const lng = req.query?.lng !== undefined ? Number(req.query.lng) : undefined;
  const x = req.query?.x !== undefined ? Number(req.query.x) : 50;
  const y = req.query?.y !== undefined ? Number(req.query.y) : 50;
  const radiusKm = Math.min(500, Math.max(1, Number(req.query?.radiusKm) || 50));
  const disasterId = req.query?.disasterId ? String(req.query.disasterId) : undefined;

  try {
    let missing: Record<string, any>[] = [];
    let found: Record<string, any>[] = [];
    let lostAssets: Record<string, any>[] = [];
    let foundAssets: Record<string, any>[] = [];
    let disasters: Record<string, any>[] = [];

    if (isMongoConfigured()) {
      const [mCol, fCol, laCol, faCol, dCol] = await Promise.all([
        getMongoCollection('missingPersons'),
        getMongoCollection('foundPersons'),
        getMongoCollection('lostAssets'),
        getMongoCollection('foundAssets'),
        getMongoCollection('disasters')
      ]);
      const filter = disasterId && disasterId !== 'All' ? { disasterId } : {};
      const [mDocs, fDocs, laDocs, faDocs, dDocs] = await Promise.all([
        mCol?.find(filter).sort({ createdAt: -1 }).limit(100).toArray() || [],
        fCol?.find(filter).sort({ createdAt: -1 }).limit(100).toArray() || [],
        laCol?.find(filter).sort({ createdAt: -1 }).limit(100).toArray() || [],
        faCol?.find(filter).sort({ createdAt: -1 }).limit(100).toArray() || [],
        dCol?.find({}).limit(50).toArray() || []
      ]);
      missing = mDocs.map((d) => sanitizePublic(serializeMongoDoc(d)!));
      found = fDocs.map((d) => sanitizePublic(serializeMongoDoc(d)!));
      lostAssets = laDocs.map((d) => sanitizePublic(serializeMongoDoc(d)!));
      foundAssets = faDocs.map((d) => sanitizePublic(serializeMongoDoc(d)!));
      disasters = dDocs.map((d) => serializeMongoDoc(d)!);
    } else {
      const ctx = await authenticateRequest(req);
      const token = ctx?.token;
      const [mDocs, fDocs, laDocs, faDocs, dDocs] = await Promise.all([
        listCollectionRest('missingPersons', token),
        listCollectionRest('foundPersons', token),
        listCollectionRest('lostAssets', token),
        listCollectionRest('foundAssets', token),
        listCollectionRest('disasters', token)
      ]);
      missing = (mDocs || []).map(sanitizePublic);
      found = (fDocs || []).map(sanitizePublic);
      lostAssets = (laDocs || []).map(sanitizePublic);
      foundAssets = (faDocs || []).map(sanitizePublic);
      disasters = dDocs || [];
    }

    const useGeo = Number.isFinite(lat) && Number.isFinite(lng);

    const scoreDistance = (coords?: { x?: number; y?: number; lat?: number; lng?: number }) => {
      if (useGeo && coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
        return Number(haversineKm(lat!, lng!, coords.lat!, coords.lng!).toFixed(2));
      }
      if (coords && Number.isFinite(coords.x) && Number.isFinite(coords.y)) {
        const dx = (coords.x! - x) * 1.2;
        const dy = (coords.y! - y) * 1.2;
        return Number(Math.sqrt(dx * dx + dy * dy).toFixed(2));
      }
      return 12;
    };

    const items = [
      ...missing.map((m) => ({
        kind: 'missingPerson',
        id: m.id,
        caseId: m.caseId,
        title: m.fullName,
        location: m.lastKnownLocation,
        status: m.status,
        disasterId: m.disasterId,
        coordinates: m.coordinates,
        photo: Array.isArray(m.photos) ? m.photos[0] : undefined,
        distanceKm: scoreDistance(m.coordinates)
      })),
      ...found.map((f) => ({
        kind: 'foundPerson',
        id: f.id,
        caseId: f.caseId,
        title: f.unidentified ? 'Unidentified Survivor' : f.approximateName,
        location: f.rescueLocation,
        status: f.status,
        disasterId: f.disasterId,
        coordinates: f.coordinates,
        photo: f.photoConsent ? f.photo : undefined,
        distanceKm: scoreDistance(f.coordinates)
      })),
      ...lostAssets.map((a) => ({
        kind: 'lostAsset',
        id: a.id,
        caseId: a.caseId,
        title: a.title,
        location: a.location,
        status: a.status,
        disasterId: a.disasterId,
        coordinates: a.coordinates,
        photo: Array.isArray(a.photos) ? a.photos[0] : undefined,
        distanceKm: scoreDistance(a.coordinates)
      })),
      ...foundAssets.map((a) => ({
        kind: 'foundAsset',
        id: a.id,
        caseId: a.caseId,
        title: a.title,
        location: a.location,
        status: a.status,
        disasterId: a.disasterId,
        coordinates: a.coordinates,
        photo: Array.isArray(a.photos) ? a.photos[0] : undefined,
        distanceKm: scoreDistance(a.coordinates)
      })),
      ...disasters.map((d) => ({
        kind: 'disaster',
        id: d.id,
        caseId: d.id,
        title: d.name,
        location: Array.isArray(d.affectedLocations) ? d.affectedLocations.join(', ') : '',
        status: d.status,
        disasterId: d.id,
        coordinates: d.coordinates,
        distanceKm: scoreDistance(d.coordinates)
      }))
    ]
      .filter((item) => (!disasterId || disasterId === 'All' || item.disasterId === disasterId) && item.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return res.status(200).json({
      reports: items,
      count: items.length,
      radiusKm,
      center: useGeo ? { lat, lng } : { x, y }
    });
  } catch (err) {
    console.error('Nearby reports API error:', err);
    return res.status(500).json({ error: 'Failed to fetch nearby reports' });
  }
}
