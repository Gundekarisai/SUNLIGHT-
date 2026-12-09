import { getFirebaseServerConfig, unwrapFirestoreDoc } from './auth.js';

function wrapFirestoreValue(val: any): any {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(wrapFirestoreValue) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = wrapFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function getBaseFirestoreUrl() {
  const cfg = getFirebaseServerConfig();
  if (!cfg.projectId) return null;
  const dbId = cfg.firestoreDatabaseId || '(default)';
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(dbId)}/documents`;
}

export async function listCollectionRest(collectionName: string, token?: string): Promise<Record<string, any>[] | null> {
  const base = getBaseFirestoreUrl();
  if (!base) return null;

  try {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${base}/${encodeURIComponent(collectionName)}?pageSize=100`, { headers });
    if (!res.ok) return null;
    const json = (await res.json()) as any;
    const docs = Array.isArray(json?.documents) ? json.documents : [];
    return docs.map(unwrapFirestoreDoc);
  } catch {
    return null;
  }
}

export async function createDocumentRest(
  collectionName: string,
  data: Record<string, any>,
  token: string,
  explicitId?: string
): Promise<Record<string, any> | null> {
  const base = getBaseFirestoreUrl();
  if (!base) return null;

  const fields: Record<string, any> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) fields[k] = wrapFirestoreValue(v);
  }

  const url = explicitId
    ? `${base}/${encodeURIComponent(collectionName)}?documentId=${encodeURIComponent(explicitId)}`
    : `${base}/${encodeURIComponent(collectionName)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ fields })
  });

  if (!res.ok) return null;
  const created = await res.json();
  return unwrapFirestoreDoc(created);
}

export async function patchDocumentRest(
  collectionName: string,
  docId: string,
  updates: Record<string, any>,
  token: string
): Promise<Record<string, any> | null> {
  const base = getBaseFirestoreUrl();
  if (!base) return null;

  const keys = Object.keys(updates).filter((k) => updates[k] !== undefined);
  if (!keys.length) return null;

  const fields: Record<string, any> = {};
  for (const k of keys) {
    fields[k] = wrapFirestoreValue(updates[k]);
  }

  const maskParams = keys.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const url = `${base}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}?${maskParams}`;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ fields })
  });

  if (!res.ok) return null;
  const updated = await res.json();
  return unwrapFirestoreDoc(updated);
}
