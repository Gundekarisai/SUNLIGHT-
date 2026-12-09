import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { ApiError, apiRequest, apiRequestStrict } from '../lib/apiClient';
import { db, handleFirestoreError, isFirebaseConfigured, OperationType, storage } from '../lib/firebase';
import {
  DEMO_ACCOUNTS,
  DEMO_AUDIT_LOGS,
  DEMO_DISASTERS,
  DEMO_FOUND,
  DEMO_FOUND_ASSETS,
  DEMO_LOST_ASSETS,
  DEMO_MATCHES,
  DEMO_MISSING,
  DEMO_NOTIFICATIONS,
  DEMO_RESTRICTED,
  DEMO_TASKS,
  DEMO_VOLUNTEERS
} from '../data/demoData';
import type {
  AppNotification,
  AssetReport,
  AuditLog,
  DisasterEvent,
  FoundPersonReport,
  MatchCandidate,
  MissingPersonReport,
  ResponseTask,
  RestrictedRecoveryCase,
  UserProfile,
  VolunteerProfile
} from '../types';

export interface ResqnetStore {
  users: UserProfile[];
  disasters: DisasterEvent[];
  missingPersons: MissingPersonReport[];
  foundPersons: FoundPersonReport[];
  restrictedRecoveryCases: RestrictedRecoveryCase[];
  lostAssets: AssetReport[];
  foundAssets: AssetReport[];
  potentialMatches: MatchCandidate[];
  volunteers: VolunteerProfile[];
  responseTasks: ResponseTask[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
}

const STORAGE_KEY = 'resqnet_local_store_v1';

export function getInitialDemoStore(): ResqnetStore {
  return {
    users: structuredClone(DEMO_ACCOUNTS),
    disasters: structuredClone(DEMO_DISASTERS),
    missingPersons: structuredClone(DEMO_MISSING),
    foundPersons: structuredClone(DEMO_FOUND),
    restrictedRecoveryCases: structuredClone(DEMO_RESTRICTED),
    lostAssets: structuredClone(DEMO_LOST_ASSETS),
    foundAssets: structuredClone(DEMO_FOUND_ASSETS),
    potentialMatches: structuredClone(DEMO_MATCHES),
    volunteers: structuredClone(DEMO_VOLUNTEERS),
    responseTasks: structuredClone(DEMO_TASKS),
    notifications: structuredClone(DEMO_NOTIFICATIONS),
    auditLogs: structuredClone(DEMO_AUDIT_LOGS)
  };
}

export function loadLocalStore(): ResqnetStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = getInitialDemoStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as ResqnetStore;
  } catch {
    return getInitialDemoStore();
  }
}

export function saveLocalStore(store: ResqnetStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Graceful quota handling
  }
}

export function resetLocalDemoStore(): ResqnetStore {
  const seed = getInitialDemoStore();
  saveLocalStore(seed);
  return seed;
}

export function generateCaseId(prefix: 'MP' | 'FP' | 'RC' | 'LA' | 'FA'): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CASE-${prefix}-2026-${rand}`;
}

function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean;
}

export async function compressImage(file: File, maxWidth = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

const ALLOWED_CLIENT_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_CLIENT_BYTES = 5 * 1024 * 1024;

export async function uploadReportImage(
  file: File,
  folder: 'public-reports' | 'restricted-recovery'
): Promise<string> {
  if (!ALLOWED_CLIENT_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }
  if (file.size > MAX_CLIENT_BYTES) {
    throw new Error('Image exceeds the 5 MB file size limit.');
  }

  const compressedDataUrl = await compressImage(file);

  // Upload through secure backend Cloudinary API first
  try {
    const res = await apiRequestStrict<{ urls?: string[]; configured?: boolean }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({ images: [compressedDataUrl], folder })
    });
    if (res?.urls?.[0]) {
      return res.urls[0];
    }
  } catch (err) {
    if (err instanceof ApiError) {
      // Only fall back when Cloudinary server env vars are not configured yet (503)
      if (err.status !== 503) {
        throw err;
      }
    }
  }

  // Fallback to Firebase Storage or compressed local data URL when Cloudinary isn't configured
  if (!isFirebaseConfigured || !storage) {
    return compressedDataUrl;
  }

  try {
    const res = await fetch(compressedDataUrl);
    const blob = await res.blob();
    const path = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
    if (folder === 'restricted-recovery') {
      return path;
    }
    return await getDownloadURL(storageRef);
  } catch {
    return compressedDataUrl;
  }
}

export async function fetchBackendAllReports(): Promise<{
  configured?: boolean;
  source?: string;
  missingPersons?: MissingPersonReport[];
  foundPersons?: FoundPersonReport[];
  lostAssets?: AssetReport[];
  foundAssets?: AssetReport[];
  disasters?: DisasterEvent[];
  volunteers?: VolunteerProfile[];
  responseTasks?: ResponseTask[];
  potentialMatches?: MatchCandidate[];
  restrictedRecoveryCases?: RestrictedRecoveryCase[];
} | null> {
  return apiRequest('/api/reports?collection=all');
}

export async function fetchNearbyReports(params: {
  lat?: number;
  lng?: number;
  x?: number;
  y?: number;
  radiusKm?: number;
  disasterId?: string;
}) {
  const qs = new URLSearchParams();
  if (params.lat !== undefined) qs.set('lat', String(params.lat));
  if (params.lng !== undefined) qs.set('lng', String(params.lng));
  if (params.x !== undefined) qs.set('x', String(params.x));
  if (params.y !== undefined) qs.set('y', String(params.y));
  if (params.radiusKm !== undefined) qs.set('radiusKm', String(params.radiusKm));
  if (params.disasterId) qs.set('disasterId', params.disasterId);
  return apiRequest<{
    reports: Array<{
      kind: string;
      id: string;
      caseId: string;
      title: string;
      location: string;
      status: string;
      disasterId?: string;
      distanceKm: number;
      photo?: string;
    }>;
    count: number;
  }>(`/api/nearby?${qs.toString()}`);
}

export async function fetchBackendNotifications() {
  return apiRequest<{ items?: AppNotification[] }>('/api/notifications');
}

export async function fetchBackendAdminData() {
  return apiRequest<{ users?: UserProfile[]; auditLogs?: AuditLog[] }>('/api/admin');
}

export async function fetchLiveFirestoreCollections(
  uid: string | undefined,
  isAuthorizedResponder: boolean,
  isAdmin: boolean
): Promise<Partial<ResqnetStore> | null> {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const [disSnap, mpSnap, fpSnap, laSnap, faSnap] = await Promise.all([
      getDocs(query(collection(db, 'disasters'), limit(50))),
      getDocs(query(collection(db, 'missingPersons'), limit(100))),
      getDocs(query(collection(db, 'foundPersons'), limit(100))),
      getDocs(query(collection(db, 'lostAssets'), limit(100))),
      getDocs(query(collection(db, 'foundAssets'), limit(100)))
    ]);

    const result: Partial<ResqnetStore> = {
      disasters: disSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DisasterEvent, 'id'>) })),
      missingPersons: mpSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MissingPersonReport, 'id'>) })),
      foundPersons: fpSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FoundPersonReport, 'id'>) })),
      lostAssets: laSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssetReport, 'id'>) })),
      foundAssets: faSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssetReport, 'id'>) }))
    };

    if (uid) {
      const matchQuery = isAuthorizedResponder
        ? query(collection(db, 'potentialMatches'), limit(100))
        : query(collection(db, 'potentialMatches'), where('restricted', '==', false), limit(100));
      const matchSnap = await getDocs(matchQuery);
      result.potentialMatches = matchSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MatchCandidate, 'id'>)
      }));

      const taskQuery = isAuthorizedResponder
        ? query(collection(db, 'responseTasks'), limit(50))
        : query(collection(db, 'responseTasks'), where('assignedTo', '==', uid), limit(50));
      const taskSnap = await getDocs(taskQuery);
      result.responseTasks = taskSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ResponseTask, 'id'>) }));

      const notifSnap = await getDocs(
        query(collection(db, 'notifications'), where('userId', 'in', isAuthorizedResponder ? [uid, 'ALL', 'RESPONDERS'] : [uid, 'ALL']), limit(50))
      );
      result.notifications = notifSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }));
    }

    if (isAuthorizedResponder) {
      const [rcSnap, volSnap] = await Promise.all([
        getDocs(query(collection(db, 'restrictedRecoveryCases'), limit(100))),
        getDocs(query(collection(db, 'volunteers'), limit(100)))
      ]);
      result.restrictedRecoveryCases = rcSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<RestrictedRecoveryCase, 'id'>)
      }));
      result.volunteers = volSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<VolunteerProfile, 'uid'>) }));
    }

    if (isAdmin) {
      const [logSnap, usrSnap] = await Promise.all([
        getDocs(query(collection(db, 'auditLogs'), limit(100))),
        getDocs(query(collection(db, 'users'), limit(100)))
      ]);
      result.auditLogs = logSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
      result.users = usrSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) }));
    }

    return result;
  } catch (err) {
    console.warn('Firestore sync partial fallback:', err);
    return null;
  }
}

export async function persistDocument(
  collectionName: string,
  data: Record<string, any>,
  explicitId?: string
): Promise<string> {
  const clean = stripUndefined(data);
  if (isFirebaseConfigured && db) {
    try {
      if (explicitId) {
        await setDoc(doc(db, collectionName, explicitId), clean, { merge: true });
        return explicitId;
      }
      const refDoc = await addDoc(collection(db, collectionName), clean);
      return refDoc.id;
    } catch (error) {
      handleFirestoreError(error, explicitId ? OperationType.WRITE : OperationType.CREATE, collectionName);
    }
  }
  return explicitId || `${collectionName}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function persistPrivateContact(
  parentCollection: 'missingPersons' | 'lostAssets',
  parentId: string,
  contactData: Record<string, any>
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const clean = stripUndefined(contactData);
  try {
    await setDoc(doc(db, parentCollection, parentId, 'private', 'contact'), clean, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${parentCollection}/${parentId}/private/contact`);
  }
}

export async function updateFirestoreDoc(
  collectionName: string,
  id: string,
  updates: Record<string, any>
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const clean = stripUndefined(updates);
  try {
    await updateDoc(doc(db, collectionName, id), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionName}/${id}`);
  }
}
