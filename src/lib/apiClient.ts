import { auth } from './firebase';

export class ApiError extends Error {
  status: number;
  data?: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function buildAuthHeaders(extra?: HeadersInit): Promise<Record<string, string>> {
  const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((extra as Record<string, string> | undefined) || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T | null> {
  try {
    const headers = await buildAuthHeaders(options.headers);
    const res = await fetch(path, { ...options, headers });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function apiRequestStrict<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = await buildAuthHeaders(options.headers);
  const res = await fetch(path, { ...options, headers });
  let payload: any = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    throw new ApiError(payload?.error || `Request failed (${res.status})`, res.status, payload);
  }
  return payload as T;
}
