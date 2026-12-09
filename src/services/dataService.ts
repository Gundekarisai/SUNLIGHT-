import { ApiError, apiRequest, apiRequestStrict } from '../lib/apiClient';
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

  // Fallback to compressed local data URL when Cloudinary isn't configured
  return compressedDataUrl;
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
