import { MongoClient, type Db, type Collection, type Document } from 'mongodb';

function getMongoUri(): string {
  return (process.env.MONGODB_URI || '').trim().replace(/^['"]|['"]$/g, '');
}

const MONGODB_DB_NAME = (process.env.MONGODB_DB_NAME || 'resqnet').trim() || 'resqnet';

declare global {
  // eslint-disable-next-line no-var
  var __resqnetMongoPromise: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var __resqnetIndexesReady: boolean | undefined;
  // eslint-disable-next-line no-var
  var __resqnetMongoCooldownUntil: number | undefined;
}

export const COLLECTION_MAP: Record<string, string> = {
  missingPersons: 'missing_persons',
  foundPersons: 'found_persons',
  lostAssets: 'lost_assets',
  foundAssets: 'found_assets',
  responseTasks: 'rescue_requests',
  restrictedRecoveryCases: 'restricted_recovery_cases',
  disasters: 'disasters',
  potentialMatches: 'potential_matches',
  volunteers: 'volunteers',
  notifications: 'notifications',
  auditLogs: 'audit_logs',
  users: 'users',
  privateContacts: 'private_contacts'
};

export function isMongoConfigured(): boolean {
  const uri = getMongoUri();
  return Boolean(uri && (uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://')));
}

export async function getMongoDb(): Promise<Db | null> {
  if (!isMongoConfigured()) return null;

  if (!globalThis.__resqnetMongoPromise) {
    const client = new MongoClient(getMongoUri(), {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 10000,
      family: 4,
      autoSelectFamily: false
    });
    globalThis.__resqnetMongoPromise = client.connect();
  }

  try {
    const client = await globalThis.__resqnetMongoPromise;
    globalThis.__resqnetMongoCooldownUntil = 0;
    const db = client.db(MONGODB_DB_NAME);

    if (!globalThis.__resqnetIndexesReady) {
      globalThis.__resqnetIndexesReady = true;
      void ensureIndexes(db).catch(() => {
        globalThis.__resqnetIndexesReady = false;
      });
    }

    return db;
  } catch (err: any) {
    globalThis.__resqnetMongoPromise = undefined;
    globalThis.__resqnetMongoCooldownUntil = Date.now() + 60_000;
    throw err;
  }
}

export async function getMongoDbSafe(): Promise<Db | null> {
  if (!isMongoConfigured()) return null;
  if (globalThis.__resqnetMongoCooldownUntil && Date.now() < globalThis.__resqnetMongoCooldownUntil) {
    return null;
  }
  try {
    return await getMongoDb();
  } catch {
    return null;
  }
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection('missing_persons').createIndex({ caseId: 1 }, { unique: true, sparse: true }),
    db.collection('missing_persons').createIndex({ disasterId: 1, createdAt: -1 }),
    db.collection('found_persons').createIndex({ caseId: 1 }, { unique: true, sparse: true }),
    db.collection('found_persons').createIndex({ disasterId: 1, createdAt: -1 }),
    db.collection('lost_assets').createIndex({ caseId: 1 }, { unique: true, sparse: true }),
    db.collection('found_assets').createIndex({ caseId: 1 }, { unique: true, sparse: true }),
    db.collection('rescue_requests').createIndex({ createdAt: -1 }),
    db.collection('restricted_recovery_cases').createIndex({ caseId: 1 }, { unique: true, sparse: true }),
    db.collection('notifications').createIndex({ userId: 1, createdAt: -1 }),
    db.collection('audit_logs').createIndex({ timestamp: -1 }),
    db.collection('users').createIndex({ uid: 1 }, { unique: true, sparse: true }),
    db.collection('users').createIndex({ email: 1 }, { unique: true, sparse: true })
  ]);
}

export async function getMongoCollection<T extends Document = Document>(
  logicalName: string
): Promise<Collection<T> | null> {
  const db = await getMongoDb();
  if (!db) return null;
  const physical = COLLECTION_MAP[logicalName] || logicalName;
  return db.collection<T>(physical);
}

export async function getMongoCollectionSafe<T extends Document = Document>(
  logicalName: string
): Promise<Collection<T> | null> {
  const db = await getMongoDbSafe();
  if (!db) return null;
  const physical = COLLECTION_MAP[logicalName] || logicalName;
  return db.collection<T>(physical);
}

/**
 * Strips MongoDB operator injection keys (`$...`, dotted paths) and dangerous fields
 * from untrusted request payloads before querying or writing.
 */
export function sanitizeMongoInput<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return input.trim() as T;
  if (typeof input !== 'object') return input;
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeMongoInput(item)) as T;
  }
  const clean: Record<string, any> = {};
  for (const [key, val] of Object.entries(input as Record<string, any>)) {
    if (key.startsWith('$') || key.includes('.')) continue;
    if (key === '_id') continue;
    if (val !== undefined) {
      clean[key] = sanitizeMongoInput(val);
    }
  }
  return clean as T;
}

export function serializeMongoDoc<T extends Record<string, any>>(doc: T | null): Record<string, any> | null {
  if (!doc) return null;
  const { _id, passwordHash: _pw, ...rest } = doc;
  return {
    id: rest.id || (_id ? String(_id) : undefined),
    ...rest
  };
}
