import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, isAuthorizedResponder } from './_lib/auth.js';
import { listCollectionRest } from './_lib/firestoreRest.js';
import { analyzeAssetImageWithGemini, scoreAssetPair, scorePersonPair } from './_lib/matching.js';

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body || {};

  // Optional non-biometric Gemini image description extraction for vehicles & belongings
  if (body.action === 'analyze-asset-image') {
    const { imageBase64, mimeType } = body;
    if (typeof imageBase64 !== 'string' || typeof mimeType !== 'string' || !mimeType.startsWith('image/')) {
      return res.status(400).json({ error: 'Valid image payload required' });
    }
    if (imageBase64.length > 6_000_000) {
      return res.status(413).json({ error: 'Image exceeds 5MB limit' });
    }
    const result = await analyzeAssetImageWithGemini(imageBase64, mimeType);
    return res.status(200).json(result);
  }

  const ctx = await authenticateRequest(req);
  const authorized = isAuthorizedResponder(ctx);

  try {
    const token = ctx?.token;
    let liveMissing: any[] | null = null;
    let liveFound: any[] | null = null;
    let liveLostAssets: any[] | null = null;
    let liveFoundAssets: any[] | null = null;
    let liveRestricted: any[] | null = null;

    const { getMongoCollection, isMongoConfigured, serializeMongoDoc } = await import('./_lib/mongodb.js');
    if (isMongoConfigured()) {
      const [mCol, fCol, laCol, faCol] = await Promise.all([
        getMongoCollection('missingPersons'),
        getMongoCollection('foundPersons'),
        getMongoCollection('lostAssets'),
        getMongoCollection('foundAssets')
      ]);
      const [mDocs, fDocs, laDocs, faDocs] = await Promise.all([
        mCol?.find({}).limit(150).toArray() || [],
        fCol?.find({}).limit(150).toArray() || [],
        laCol?.find({}).limit(150).toArray() || [],
        faCol?.find({}).limit(150).toArray() || []
      ]);
      liveMissing = mDocs.map((d) => serializeMongoDoc(d));
      liveFound = fDocs.map((d) => serializeMongoDoc(d));
      liveLostAssets = laDocs.map((d) => serializeMongoDoc(d));
      liveFoundAssets = faDocs.map((d) => serializeMongoDoc(d));
      if (authorized) {
        const rcCol = await getMongoCollection('restrictedRecoveryCases');
        const rcDocs = (await rcCol?.find({}).limit(100).toArray()) || [];
        liveRestricted = rcDocs.map((d) => serializeMongoDoc(d));
      }
    } else {
      [liveMissing, liveFound, liveLostAssets, liveFoundAssets] = await Promise.all([
        listCollectionRest('missingPersons', token),
        listCollectionRest('foundPersons', token),
        listCollectionRest('lostAssets', token),
        listCollectionRest('foundAssets', token)
      ]);
    }

    const missing = Array.isArray(body.missingPersons) && body.missingPersons.length ? body.missingPersons : liveMissing || [];
    const found = Array.isArray(body.foundPersons) && body.foundPersons.length ? body.foundPersons : liveFound || [];
    const lostAssets = Array.isArray(body.lostAssets) && body.lostAssets.length ? body.lostAssets : liveLostAssets || [];
    const foundAssets = Array.isArray(body.foundAssets) && body.foundAssets.length ? body.foundAssets : liveFoundAssets || [];

    const candidates: any[] = [];

    for (const m of missing) {
      if (m.status === 'Reunited' || m.status === 'Closed') continue;
      for (const f of found) {
        const result = scorePersonPair(m, f);
        if (result.score >= 50) {
          candidates.push({
            matchType: 'missing-found',
            sourceId: m.id,
            sourceCaseId: m.caseId,
            sourceLabel: m.fullName,
            targetId: f.id,
            targetCaseId: f.caseId,
            targetLabel: f.unidentified ? `Unidentified (${f.hospitalOrShelter || 'Shelter'})` : f.approximateName,
            restricted: false,
            ...result
          });
        }
      }
    }

    if (authorized) {
      if (!liveRestricted && !isMongoConfigured()) {
        liveRestricted = await listCollectionRest('restrictedRecoveryCases', token);
      }
      const restricted =
        Array.isArray(body.restrictedRecoveryCases) && body.restrictedRecoveryCases.length
          ? body.restrictedRecoveryCases
          : liveRestricted || [];

      for (const m of missing) {
        if (m.status === 'Reunited' || m.status === 'Closed') continue;
        for (const r of restricted) {
          const result = scorePersonPair(m, r);
          if (result.score >= 50) {
            candidates.push({
              matchType: 'missing-restricted',
              sourceId: m.id,
              sourceCaseId: m.caseId,
              sourceLabel: m.fullName,
              targetId: r.id,
              targetCaseId: r.caseId,
              targetLabel: `Restricted Recovery (${r.authorityHandling || 'Forensic Unit'})`,
              restricted: true,
              ...result
            });
          }
        }
      }
    }

    for (const la of lostAssets) {
      for (const fa of foundAssets) {
        const result = scoreAssetPair(la, fa);
        if (result.score >= 50) {
          candidates.push({
            matchType: 'asset-asset',
            sourceId: la.id,
            sourceCaseId: la.caseId,
            sourceLabel: `${la.title || 'Lost Asset'}${la.registrationNumber ? ` (${la.registrationNumber})` : ''}`,
            targetId: fa.id,
            targetCaseId: fa.caseId,
            targetLabel: `${fa.title || 'Recovered Asset'}${fa.registrationNumber ? ` (${fa.registrationNumber})` : ''}`,
            restricted: false,
            ...result
          });
        }
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    return res.status(200).json({
      candidates,
      engine: 'weighted-fuzzy-v1',
      note: 'Match percentages are search-ranking scores only; manual responder verification is mandatory.'
    });
  } catch (err) {
    console.error('Match API error:', err);
    return res.status(500).json({ error: 'Failed to execute matching engine' });
  }
}
