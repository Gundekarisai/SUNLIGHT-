import type { VercelRequest, VercelResponse } from '@vercel/node';
import { normalizePlate, normalizeText } from './_lib/matching.js';
import { getMongoCollectionSafe, isMongoConfigured, serializeMongoDoc } from './_lib/mongodb.js';

function sanitizePublicRecord(doc: Record<string, any>) {
  const { reporterPhone, reporterEmail, privateContact, ...safe } = doc;
  return safe;
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const q = normalizeText(req.query?.q || '');
  const plateQ = normalizePlate(req.query?.q || '');
  const tab = String(req.query?.tab || 'all');

  try {
    let missingDocs: Record<string, any>[] = [];
    let foundDocs: Record<string, any>[] = [];
    let lostDocs: Record<string, any>[] = [];
    let foundAssetDocs: Record<string, any>[] = [];

    if (isMongoConfigured()) {
      const [mCol, fCol, laCol, faCol] = await Promise.all([
        getMongoCollectionSafe('missingPersons'),
        getMongoCollectionSafe('foundPersons'),
        getMongoCollectionSafe('lostAssets'),
        getMongoCollectionSafe('foundAssets')
      ]);
      const [mRaw, fRaw, laRaw, faRaw] = await Promise.all([
        mCol?.find({}).sort({ createdAt: -1 }).limit(150).toArray() || [],
        fCol?.find({}).sort({ createdAt: -1 }).limit(150).toArray() || [],
        laCol?.find({}).sort({ createdAt: -1 }).limit(150).toArray() || [],
        faCol?.find({}).sort({ createdAt: -1 }).limit(150).toArray() || []
      ]);
      missingDocs = mRaw.map((d) => serializeMongoDoc(d)!);
      foundDocs = fRaw.map((d) => serializeMongoDoc(d)!);
      lostDocs = laRaw.map((d) => serializeMongoDoc(d)!);
      foundAssetDocs = faRaw.map((d) => serializeMongoDoc(d)!);
    }

    const matchesQuery = (obj: Record<string, any>, isVehicle = false) => {
      if (!q) return true;
      const hay = normalizeText(
        [
          obj.caseId,
          obj.fullName,
          obj.approximateName,
          obj.lastKnownLocation,
          obj.rescueLocation,
          obj.hospitalOrShelter,
          obj.location,
          obj.clothingDescription,
          obj.clothing,
          obj.title,
          obj.manufacturer,
          obj.model,
          obj.color,
          obj.description,
          obj.category
        ].join(' ')
      );
      if (hay.includes(q)) return true;
      if (isVehicle && plateQ && normalizePlate(obj.registrationNumber).includes(plateQ)) return true;
      return false;
    };

    const people =
      tab === 'all' || tab === 'people'
        ? missingDocs.map(sanitizePublicRecord).filter((d) => matchesQuery(d))
        : [];

    const rescued =
      tab === 'all' || tab === 'rescued'
        ? foundDocs.map(sanitizePublicRecord).filter((d) => matchesQuery(d))
        : [];

    const allAssets = [
      ...lostDocs.map((d) => sanitizePublicRecord({ direction: 'lost', ...d })),
      ...foundAssetDocs.map((d) => sanitizePublicRecord({ direction: 'found', ...d }))
    ];

    const vehicles =
      tab === 'all' || tab === 'vehicles'
        ? allAssets.filter((a: any) => ['Motorcycles', 'Cars', 'Bicycles'].includes(a.category) && matchesQuery(a, true))
        : [];

    const belongings =
      tab === 'all' || tab === 'belongings'
        ? allAssets.filter((a: any) => !['Motorcycles', 'Cars', 'Bicycles'].includes(a.category) && matchesQuery(a, false))
        : [];

    return res.status(200).json({ people, rescued, vehicles, belongings });
  } catch (err) {
    console.error('Search API error:', err);
    return res.status(500).json({ error: 'Search query failed' });
  }
}
