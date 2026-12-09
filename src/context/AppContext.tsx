import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { ApiError, apiRequest, apiRequestStrict } from '../lib/apiClient';
import { computeAssetMatch, computePersonMatch, computeRestrictedMatch } from '../lib/matchingClient';
import {
  fetchBackendAdminData,
  fetchBackendAllReports,
  fetchBackendNotifications,
  fetchLiveFirestoreCollections,
  generateCaseId,
  loadLocalStore,
  persistDocument,
  persistPrivateContact,
  resetLocalDemoStore,
  saveLocalStore,
  updateFirestoreDoc,
  type ResqnetStore
} from '../services/dataService';
import type {
  AppNotification,
  AssetReport,
  AuditLog,
  CaseStatus,
  DisasterEvent,
  FoundPersonReport,
  Language,
  MatchCandidate,
  MissingPersonReport,
  ResponseTask,
  RestrictedRecoveryCase,
  UserProfile,
  UserRole,
  VolunteerProfile
} from '../types';

export interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
}

interface AppContextValue {
  route: string;
  navigate: (path: string) => void;
  user: UserProfile | null;
  authLoading: boolean;
  isDemoSession: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  lowBandwidth: boolean;
  setLowBandwidth: (v: boolean) => void;
  store: ResqnetStore;
  loadingData: boolean;
  toasts: ToastMessage[];
  pushToast: (title: string, type?: ToastMessage['type']) => void;
  confirmState: ConfirmState;
  askConfirm: (title: string, description: string, onConfirm: () => void) => void;
  closeConfirm: () => void;
  isAuthorizedResponder: boolean;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string, wantVolunteer?: boolean) => Promise<void>;
  loginDemoAccount: (uid: string) => void;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateOwnProfile: (updates: Partial<Pick<UserProfile, 'name' | 'phone' | 'location' | 'organization' | 'language'>>) => Promise<void>;
  createMissingReport: (
    input: Omit<MissingPersonReport, 'id' | 'caseId' | 'status' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<MissingPersonReport>;
  updateMissingReport: (id: string, updates: Partial<MissingPersonReport>) => Promise<void>;
  createFoundReport: (
    input: Omit<FoundPersonReport, 'id' | 'caseId' | 'status' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<FoundPersonReport>;
  updateFoundStatus: (id: string, status: FoundPersonReport['status']) => Promise<void>;
  createRestrictedCase: (
    input: Omit<RestrictedRecoveryCase, 'id' | 'caseId' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<RestrictedRecoveryCase>;
  logRestrictedAccess: (caseId: string) => Promise<void>;
  createAssetReport: (
    input: Omit<AssetReport, 'id' | 'caseId' | 'status' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<AssetReport>;
  runMatchingEngine: () => Promise<MatchCandidate[]>;
  updateMatchStatus: (matchId: string, status: MatchCandidate['status']) => Promise<void>;
  createDisaster: (input: Omit<DisasterEvent, 'id'>) => Promise<DisasterEvent>;
  saveVolunteerProfile: (profile: Omit<VolunteerProfile, 'uid' | 'verified'>) => Promise<void>;
  createTask: (task: Omit<ResponseTask, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  updateTaskStatus: (id: string, status: ResponseTask['status']) => Promise<void>;
  verifyResponder: (uid: string, role: UserRole, verified: boolean) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  sendEmergencyBroadcast: (title: string, message: string) => Promise<void>;
  deleteReport: (
    collection: 'missingPersons' | 'foundPersons' | 'lostAssets' | 'foundAssets' | 'restrictedRecoveryCases',
    id: string
  ) => Promise<void>;
  resetDemoWorkspace: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('resqnet_demo_user');
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [language, setLanguageState] = useState<Language>(
    () => (localStorage.getItem('resqnet_lang') as Language) || 'en'
  );
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [store, setStore] = useState<ResqnetStore>(() => loadLocalStore());
  const [loadingData, setLoadingData] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {}
  });

  const navigate = (path: string) => {
    if (path !== route) {
      window.history.pushState({}, '', path);
      setRoute(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const pushToast = (title: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, title, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const askConfirm = (title: string, description: string, onConfirm: () => void) => {
    setConfirmState({ open: true, title, description, onConfirm });
  };

  const closeConfirm = () => setConfirmState((s) => ({ ...s, open: false }));

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('resqnet_lang', lang);
  };

  const [backendConnected, setBackendConnected] = useState(false);

  const isAuthorizedResponder = Boolean(
    user && (user.role === 'admin' || (user.role === 'responder' && user.verified))
  );
  const isAdmin = Boolean(user && user.role === 'admin');
  const isExplicitDemo = Boolean(user?.isDemo);
  const isDemoSession = Boolean(isExplicitDemo || (!backendConnected && (!isFirebaseConfigured || !user)));

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAuthLoading(false);
        return;
      }
      localStorage.removeItem('resqnet_demo_user');
      try {
        const snap = await getDoc(doc(db!, 'users', fbUser.uid));
        let resolvedUser: UserProfile;
        if (snap.exists()) {
          const data = snap.data() as Omit<UserProfile, 'uid'>;
          resolvedUser = { uid: fbUser.uid, ...data };
        } else {
          const isBootAdmin = fbUser.email === 'saigundekari@gmail.com' && fbUser.emailVerified;
          const profile: UserProfile = {
            uid: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
            email: fbUser.email || '',
            role: 'public',
            verified: false,
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(db!, 'users', fbUser.uid), profile);
          resolvedUser = isBootAdmin ? { ...profile, role: 'admin', verified: true } : profile;
        }
        setUser(resolvedUser);
        // Sync user identity safely to MongoDB when configured
        void apiRequest('/api/reports', {
          method: 'POST',
          body: JSON.stringify({ collection: 'users', data: { name: resolvedUser.name } })
        });
      } catch {
        pushToast('Unable to load user profile', 'error');
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (isExplicitDemo) return;
    let cancelled = false;

    const mergeList = <T extends { id?: string; caseId?: string }>(live: T[] | undefined, fallback: T[]): T[] => {
      if (!live || live.length === 0) return fallback;
      const seen = new Set(live.map((x) => x.caseId || x.id).filter(Boolean));
      const remainingDemo = fallback.filter((x) => !seen.has(x.caseId || x.id));
      return [...live, ...remainingDemo];
    };

    const syncAll = async () => {
      setLoadingData(true);
      try {
        const [mongoRes, notifRes, adminRes] = await Promise.all([
          fetchBackendAllReports(),
          fetchBackendNotifications(),
          isAdmin ? fetchBackendAdminData() : Promise.resolve(null)
        ]);

        if (!cancelled && mongoRes?.configured && mongoRes.source === 'mongodb') {
          setBackendConnected(true);
          setStore((prev) => ({
            ...prev,
            disasters: mergeList(mongoRes.disasters, prev.disasters),
            missingPersons: mergeList(mongoRes.missingPersons, prev.missingPersons),
            foundPersons: mergeList(mongoRes.foundPersons, prev.foundPersons),
            lostAssets: mergeList(mongoRes.lostAssets, prev.lostAssets),
            foundAssets: mergeList(mongoRes.foundAssets, prev.foundAssets),
            potentialMatches: mergeList(mongoRes.potentialMatches, prev.potentialMatches),
            restrictedRecoveryCases: isAuthorizedResponder
              ? mergeList(mongoRes.restrictedRecoveryCases, prev.restrictedRecoveryCases)
              : prev.restrictedRecoveryCases,
            volunteers: mongoRes.volunteers?.length ? mongoRes.volunteers : prev.volunteers,
            responseTasks: mongoRes.responseTasks?.length ? mongoRes.responseTasks : prev.responseTasks,
            notifications: notifRes?.items?.length ? notifRes.items : prev.notifications,
            users: adminRes?.users?.length ? adminRes.users : prev.users,
            auditLogs: adminRes?.auditLogs?.length ? adminRes.auditLogs : prev.auditLogs
          }));
          setLoadingData(false);
          return;
        }

        if (isFirebaseConfigured && user && !user.isDemo) {
          const live = await fetchLiveFirestoreCollections(user.uid, isAuthorizedResponder, isAdmin);
          if (!cancelled && live) {
            setStore((prev) => ({
              ...prev,
              disasters: live.disasters?.length ? live.disasters : prev.disasters,
              missingPersons: live.missingPersons?.length ? live.missingPersons : prev.missingPersons,
              foundPersons: live.foundPersons?.length ? live.foundPersons : prev.foundPersons,
              lostAssets: live.lostAssets?.length ? live.lostAssets : prev.lostAssets,
              foundAssets: live.foundAssets?.length ? live.foundAssets : prev.foundAssets,
              potentialMatches: live.potentialMatches?.length ? live.potentialMatches : prev.potentialMatches,
              restrictedRecoveryCases: live.restrictedRecoveryCases || prev.restrictedRecoveryCases,
              volunteers: live.volunteers?.length ? live.volunteers : prev.volunteers,
              responseTasks: live.responseTasks?.length ? live.responseTasks : prev.responseTasks,
              notifications: live.notifications?.length ? live.notifications : prev.notifications,
              auditLogs: live.auditLogs?.length ? live.auditLogs : prev.auditLogs,
              users: live.users?.length ? live.users : prev.users
            }));
          }
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    };

    void syncAll();
    return () => {
      cancelled = true;
    };
  }, [user?.uid, isAuthorizedResponder, isAdmin, isExplicitDemo]);

  const updateStore = (updater: (prev: ResqnetStore) => ResqnetStore) => {
    setStore((prev) => {
      const next = updater(prev);
      saveLocalStore(next);
      return next;
    });
  };

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error('Firebase Auth is not configured. Use Demo Accounts below.');
    }
    localStorage.removeItem('resqnet_demo_user');
    await signInWithPopup(auth, googleProvider);
    pushToast('Signed in with Google', 'success');
    navigate('/dashboard');
  };

  const loginWithEmail = async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      const found = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (found) {
        setUser(found);
        localStorage.setItem('resqnet_demo_user', JSON.stringify(found));
        pushToast(`Signed in to Demo Account: ${found.name}`, 'success');
        navigate('/dashboard');
        return;
      }
      throw new Error('Select a Demo Account or sign in with Google.');
    }
    localStorage.removeItem('resqnet_demo_user');
    await signInWithEmailAndPassword(auth, email, password);
    pushToast('Signed in successfully', 'success');
    navigate('/dashboard');
  };

  const registerWithEmail = async (name: string, email: string, password: string, wantVolunteer = false) => {
    if (!isFirebaseConfigured || !auth || !db) {
      const newProfile: UserProfile = {
        uid: `demo-user-${Date.now()}`,
        name,
        email,
        role: wantVolunteer ? 'volunteer' : 'public',
        verified: false,
        createdAt: new Date().toISOString(),
        isDemo: true
      };
      updateStore((s) => ({ ...s, users: [newProfile, ...s.users] }));
      setUser(newProfile);
      localStorage.setItem('resqnet_demo_user', JSON.stringify(newProfile));
      pushToast('Registered in Demo Workspace (Public role)', 'success');
      navigate('/dashboard');
      return;
    }

    const cred = await createUserWithEmailAndPassword(auth, email, password);
    // Security rules strictly require role == 'public' and verified == false on user creation
    const profile: UserProfile = {
      uid: cred.user.uid,
      name,
      email,
      role: 'public',
      verified: false,
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'users', cred.user.uid), profile);
    setUser(profile);
    pushToast('Account created successfully', 'success');
    navigate('/dashboard');
  };

  const loginDemoAccount = (uid: string) => {
    const acc = store.users.find((u) => u.uid === uid);
    if (!acc) return;
    setUser(acc);
    localStorage.setItem('resqnet_demo_user', JSON.stringify(acc));
    pushToast(`Demo session active as ${acc.name}`, 'info');
    navigate('/dashboard');
  };

  const logout = async () => {
    localStorage.removeItem('resqnet_demo_user');
    if (isFirebaseConfigured && auth?.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    pushToast('Signed out', 'info');
    navigate('/');
  };

  const resetPassword = async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      pushToast(`Demo password reset simulated for ${email}`, 'info');
      return;
    }
    await sendPasswordResetEmail(auth, email);
    pushToast('Password reset email sent', 'success');
  };

  const updateOwnProfile: AppContextValue['updateOwnProfile'] = async (updates) => {
    if (!user) return;
    const updatedAt = new Date().toISOString();
    if (!user.isDemo && isFirebaseConfigured) {
      await updateFirestoreDoc('users', user.uid, { ...updates, updatedAt });
    }
    const nextUser = { ...user, ...updates, updatedAt };
    setUser(nextUser);
    if (user.isDemo) localStorage.setItem('resqnet_demo_user', JSON.stringify(nextUser));
    updateStore((s) => ({
      ...s,
      users: s.users.map((u) => (u.uid === user.uid ? nextUser : u))
    }));
    pushToast('Profile updated', 'success');
  };

  const addNotification = async (notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
    const record: AppNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      read: false,
      createdAt: new Date().toISOString(),
      isDemo: isExplicitDemo || (!backendConnected && !isFirebaseConfigured)
    };
    if (!isExplicitDemo && (backendConnected || user)) {
      const apiSaved = await apiRequest<AppNotification>('/api/notifications', {
        method: 'POST',
        body: JSON.stringify({ ...notif, broadcast: notif.userId === 'ALL' })
      });
      if (apiSaved?.id) {
        record.id = apiSaved.id;
      } else if (!backendConnected && isFirebaseConfigured && user) {
        record.id = await persistDocument('notifications', record);
      }
    }
    updateStore((s) => ({ ...s, notifications: [record, ...s.notifications] }));
  };

  const persistToBackend = async <T extends Record<string, any>>(
    collectionName: string,
    payload: Record<string, any>
  ): Promise<T | null> => {
    try {
      return await apiRequestStrict<T>('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ collection: collectionName, data: payload })
      });
    } catch (err) {
      if (err instanceof ApiError && err.status !== 503) {
        pushToast(err.message, 'error');
        throw err;
      }
      return null;
    }
  };

  const patchOnBackend = async (
    collectionName: string,
    id: string,
    updates: Record<string, any>
  ): Promise<boolean> => {
    try {
      await apiRequestStrict('/api/reports', {
        method: 'PATCH',
        body: JSON.stringify({ collection: collectionName, id, updates })
      });
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status !== 503) {
        pushToast(err.message, 'error');
        throw err;
      }
      return false;
    }
  };

  const createMissingReport: AppContextValue['createMissingReport'] = async (input) => {
    const now = new Date().toISOString();
    const { reporterPhone, reporterEmail, ...publicFields } = input;
    const caseId = generateCaseId('MP');
    const draftPayload: Record<string, any> = {
      ...publicFields,
      reporterPhone,
      reporterEmail,
      caseId,
      status: 'Missing',
      createdBy: user?.uid || 'public-web',
      createdAt: now,
      updatedAt: now,
      coordinates: input.coordinates || { x: 40 + Math.random() * 35, y: 35 + Math.random() * 35 }
    };

    let id = `mp-${Date.now()}`;
    if (!isExplicitDemo) {
      const created = await persistToBackend<MissingPersonReport>('missingPersons', draftPayload);
      if (created?.id) {
        id = created.id;
        setBackendConnected(true);
      } else if (isFirebaseConfigured && user) {
        const { reporterPhone: _p, reporterEmail: _e, ...fbPublic } = draftPayload;
        id = await persistDocument('missingPersons', { ...fbPublic, isDemo: false });
        await persistPrivateContact('missingPersons', id, {
          reporterPhone: reporterPhone || '',
          reporterEmail: reporterEmail || '',
          createdBy: user.uid,
          updatedAt: now
        });
      }
    }

    const saved: MissingPersonReport = {
      ...publicFields,
      caseId,
      status: 'Missing',
      createdBy: user?.uid || 'public-web',
      createdAt: now,
      updatedAt: now,
      coordinates: draftPayload.coordinates,
      reporterPhone,
      reporterEmail,
      id,
      isDemo: isExplicitDemo
    };

    const newMatches: MatchCandidate[] = [];
    for (const f of store.foundPersons) {
      const m = computePersonMatch(saved, f);
      if (m.score >= 50) {
        newMatches.push({
          ...m,
          id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          status: 'Pending Review',
          createdAt: now
        });
      }
    }

    updateStore((s) => ({
      ...s,
      missingPersons: [saved, ...s.missingPersons],
      potentialMatches: [...newMatches, ...s.potentialMatches]
    }));

    if (newMatches.length > 0 && user) {
      await addNotification({
        userId: user.uid,
        title: `Potential Match Candidate (${newMatches[0].score}%)`,
        message: `Report ${saved.caseId} matched attributes with rescued record ${newMatches[0].targetCaseId}.`,
        caseId: saved.caseId,
        route: '/matching',
        type: 'match'
      });
    }
    pushToast(`Missing report ${saved.caseId} submitted`, 'success');
    return saved;
  };

  const updateMissingReport = async (id: string, updates: Partial<MissingPersonReport>) => {
    const updatedAt = new Date().toISOString();
    const { reporterPhone: _p, reporterEmail: _e, ...safeUpdates } = updates;
    if (!isExplicitDemo) {
      const patched = await patchOnBackend('missingPersons', id, safeUpdates);
      if (!patched && isFirebaseConfigured && user) {
        await updateFirestoreDoc('missingPersons', id, { ...safeUpdates, updatedAt });
      }
    }
    updateStore((s) => ({
      ...s,
      missingPersons: s.missingPersons.map((m) => (m.id === id ? { ...m, ...safeUpdates, updatedAt } : m))
    }));
    pushToast('Report updated', 'success');
  };

  const createFoundReport: AppContextValue['createFoundReport'] = async (input) => {
    const now = new Date().toISOString();
    const draft: Omit<FoundPersonReport, 'id'> = {
      ...input,
      caseId: generateCaseId('FP'),
      status: isAuthorizedResponder ? 'Verified rescued' : 'Pending verification',
      createdBy: user?.uid || 'public-web',
      createdAt: now,
      updatedAt: now,
      coordinates: input.coordinates || { x: 42 + Math.random() * 35, y: 38 + Math.random() * 30 },
      isDemo: isExplicitDemo
    };

    let id = `fp-${Date.now()}`;
    if (!isExplicitDemo) {
      const created = await persistToBackend<FoundPersonReport>('foundPersons', draft);
      if (created?.id) {
        id = created.id;
        setBackendConnected(true);
      } else if (isFirebaseConfigured && user) {
        id = await persistDocument('foundPersons', draft);
      }
    }

    const saved: FoundPersonReport = { ...draft, id };

    const newMatches: MatchCandidate[] = [];
    for (const m of store.missingPersons) {
      const res = computePersonMatch(m, saved);
      if (res.score >= 50) {
        newMatches.push({
          ...res,
          id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          status: 'Pending Review',
          createdAt: now
        });
      }
    }

    updateStore((s) => ({
      ...s,
      foundPersons: [saved, ...s.foundPersons],
      potentialMatches: [...newMatches, ...s.potentialMatches]
    }));

    if (newMatches.length > 0 && user) {
      await addNotification({
        userId: user.uid,
        title: `New Rescue Match Candidate (${newMatches[0].score}%)`,
        message: `Rescued report ${saved.caseId} may relate to ${newMatches[0].sourceCaseId}. Review required.`,
        caseId: saved.caseId,
        route: '/matching',
        type: 'match'
      });
    }
    pushToast(`Found person report ${saved.caseId} recorded`, 'success');
    return saved;
  };

  const updateFoundStatus = async (id: string, status: FoundPersonReport['status']) => {
    const updatedAt = new Date().toISOString();
    if (!isExplicitDemo) {
      const patched = await patchOnBackend('foundPersons', id, { status });
      if (!patched && isFirebaseConfigured && user) {
        await updateFirestoreDoc('foundPersons', id, { status, updatedAt });
      }
    }
    updateStore((s) => ({
      ...s,
      foundPersons: s.foundPersons.map((f) => (f.id === id ? { ...f, status, updatedAt } : f))
    }));
    pushToast(`Found record updated to ${status}`, 'success');
  };

  const createRestrictedCase: AppContextValue['createRestrictedCase'] = async (input) => {
    if (!isAuthorizedResponder) throw new Error('Unauthorized');
    const now = new Date().toISOString();
    const draft: Omit<RestrictedRecoveryCase, 'id'> = {
      ...input,
      caseId: generateCaseId('RC'),
      createdBy: user?.uid || 'responder',
      createdAt: now,
      updatedAt: now,
      isDemo: isExplicitDemo
    };

    let id = `rc-${Date.now()}`;
    if (!isExplicitDemo) {
      const created = await persistToBackend<RestrictedRecoveryCase>('restrictedRecoveryCases', draft);
      if (created?.id) {
        id = created.id;
        setBackendConnected(true);
      } else if (isFirebaseConfigured && user) {
        id = await persistDocument('restrictedRecoveryCases', draft);
      }
    }

    const saved: RestrictedRecoveryCase = { ...draft, id };

    const log: AuditLog = {
      id: `log-${Date.now()}`,
      actorId: user?.uid || '',
      actorEmail: user?.email || '',
      action: 'CREATE_RESTRICTED_CASE',
      targetId: saved.caseId,
      timestamp: now,
      isDemo: isExplicitDemo
    };
    if (!isExplicitDemo && !backendConnected && isFirebaseConfigured && user) {
      await persistDocument('auditLogs', log);
    }

    const restrictedMatches: MatchCandidate[] = [];
    for (const m of store.missingPersons) {
      const res = computeRestrictedMatch(m, saved);
      if (res.score >= 55) {
        restrictedMatches.push({
          ...res,
          id: `match-r-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          status: 'Pending Review',
          createdAt: now
        });
      }
    }

    updateStore((s) => ({
      ...s,
      restrictedRecoveryCases: [saved, ...s.restrictedRecoveryCases],
      potentialMatches: [...restrictedMatches, ...s.potentialMatches],
      auditLogs: [log, ...s.auditLogs]
    }));

    if (restrictedMatches.length > 0) {
      await addNotification({
        userId: 'RESPONDERS',
        title: 'Confidential Restricted Match Flagged',
        message: `Authorized review requested for restricted case ${saved.caseId} (non-public).`,
        caseId: saved.caseId,
        route: '/restricted-recovery',
        type: 'restricted'
      });
    }
    pushToast(`Restricted recovery record ${saved.caseId} securely logged`, 'success');
    return saved;
  };

  const logRestrictedAccess = async (caseId: string) => {
    if (!isAuthorizedResponder || !user) return;
    const entry: AuditLog = {
      id: `log-${Date.now()}`,
      actorId: user.uid,
      actorEmail: user.email,
      action: 'VIEW_RESTRICTED_RECOVERY',
      targetId: caseId,
      timestamp: new Date().toISOString(),
      isDemo: isExplicitDemo
    };
    if (!isExplicitDemo) {
      const logged = await apiRequest('/api/admin', {
        method: 'POST',
        body: JSON.stringify({ action: 'log-restricted-access', caseId })
      });
      if (!logged && isFirebaseConfigured) {
        await persistDocument('auditLogs', entry);
      }
    }
    updateStore((s) => ({ ...s, auditLogs: [entry, ...s.auditLogs.slice(0, 49)] }));
  };

  const createAssetReport: AppContextValue['createAssetReport'] = async (input) => {
    const now = new Date().toISOString();
    const col = input.direction === 'lost' ? 'lostAssets' : 'foundAssets';
    const prefix = input.direction === 'lost' ? 'LA' : 'FA';
    const { privateContact, ...publicFields } = input;

    const draftPayload: Record<string, any> = {
      ...publicFields,
      privateContact,
      caseId: generateCaseId(prefix),
      status: 'Open',
      createdBy: user?.uid || 'public-web',
      createdAt: now,
      updatedAt: now,
      coordinates: input.coordinates || { x: 45 + Math.random() * 35, y: 40 + Math.random() * 30 }
    };

    let id = `${prefix.toLowerCase()}-${Date.now()}`;
    if (!isExplicitDemo) {
      const created = await persistToBackend<AssetReport>(col, draftPayload);
      if (created?.id) {
        id = created.id;
        setBackendConnected(true);
      } else if (isFirebaseConfigured && user) {
        const { privateContact: _pc, ...fbPublic } = draftPayload;
        id = await persistDocument(col, fbPublic);
        if (input.direction === 'lost' && privateContact) {
          await persistPrivateContact('lostAssets', id, {
            privateContact,
            createdBy: user.uid,
            updatedAt: now
          });
        }
      }
    }

    const saved: AssetReport = {
      ...publicFields,
      caseId: draftPayload.caseId,
      status: 'Open',
      createdBy: user?.uid || 'public-web',
      createdAt: now,
      updatedAt: now,
      coordinates: draftPayload.coordinates,
      privateContact,
      id,
      isDemo: isExplicitDemo
    };
    const counterparts = input.direction === 'lost' ? store.foundAssets : store.lostAssets;
    const newMatches: MatchCandidate[] = [];
    for (const c of counterparts) {
      const lost = input.direction === 'lost' ? saved : c;
      const found = input.direction === 'found' ? saved : c;
      const res = computeAssetMatch(lost, found);
      if (res.score >= 50) {
        newMatches.push({
          ...res,
          id: `match-a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          status: 'Pending Review',
          createdAt: now
        });
      }
    }

    updateStore((s) => ({
      ...s,
      lostAssets: input.direction === 'lost' ? [saved, ...s.lostAssets] : s.lostAssets,
      foundAssets: input.direction === 'found' ? [saved, ...s.foundAssets] : s.foundAssets,
      potentialMatches: [...newMatches, ...s.potentialMatches]
    }));

    if (newMatches.length > 0 && user) {
      await addNotification({
        userId: user.uid,
        title: `Possible Asset/Vehicle Match (${newMatches[0].score}%)`,
        message: `${saved.caseId} matched ${newMatches[0].targetCaseId} (${newMatches[0].matchingCharacteristics[0] || 'attribute overlap'}).`,
        caseId: saved.caseId,
        route: '/assets',
        type: 'match'
      });
    }
    pushToast(`Asset report ${saved.caseId} submitted`, 'success');
    return saved;
  };

  const runMatchingEngine = async (): Promise<MatchCandidate[]> => {
    // Call server-side matching API when possible, with full deterministic fallback
    const serverRes = await apiRequest<{ candidates?: MatchCandidate[] }>('/api/match', {
      method: 'POST',
      body: JSON.stringify({
        missingPersons: store.missingPersons,
        foundPersons: store.foundPersons,
        lostAssets: store.lostAssets,
        foundAssets: store.foundAssets,
        restrictedRecoveryCases: isAuthorizedResponder ? store.restrictedRecoveryCases : []
      })
    });

    const now = new Date().toISOString();
    let computed: MatchCandidate[] = [];

    if (serverRes?.candidates?.length) {
      computed = serverRes.candidates.map((c, idx) => {
        const existing = store.potentialMatches.find((x) => x.sourceId === c.sourceId && x.targetId === c.targetId);
        return {
          ...c,
          id: existing?.id || `m-srv-${idx}-${Date.now()}`,
          status: existing?.status || 'Pending Review',
          createdAt: existing?.createdAt || now,
          isDemo: isDemoSession
        };
      });
    } else {
      for (const m of store.missingPersons) {
        if (m.status === 'Reunited' || m.status === 'Closed') continue;
        for (const f of store.foundPersons) {
          const r = computePersonMatch(m, f);
          if (r.score >= 50) {
            const existing = store.potentialMatches.find((x) => x.sourceId === m.id && x.targetId === f.id);
            computed.push({
              ...r,
              id: existing?.id || `m-pf-${m.id}-${f.id}`,
              status: existing?.status || 'Pending Review',
              createdAt: existing?.createdAt || now
            });
          }
        }
        if (isAuthorizedResponder) {
          for (const rc of store.restrictedRecoveryCases) {
            const r = computeRestrictedMatch(m, rc);
            if (r.score >= 50) {
              const existing = store.potentialMatches.find((x) => x.sourceId === m.id && x.targetId === rc.id);
              computed.push({
                ...r,
                id: existing?.id || `m-pr-${m.id}-${rc.id}`,
                status: existing?.status || 'Pending Review',
                createdAt: existing?.createdAt || now
              });
            }
          }
        }
      }

      for (const la of store.lostAssets) {
        for (const fa of store.foundAssets) {
          const r = computeAssetMatch(la, fa);
          if (r.score >= 50) {
            const existing = store.potentialMatches.find((x) => x.sourceId === la.id && x.targetId === fa.id);
            computed.push({
              ...r,
              id: existing?.id || `m-aa-${la.id}-${fa.id}`,
              status: existing?.status || 'Pending Review',
              createdAt: existing?.createdAt || now
            });
          }
        }
      }
      computed.sort((a, b) => b.score - a.score);
    }

    updateStore((s) => ({ ...s, potentialMatches: computed }));
    pushToast(`Matching scan complete: ${computed.length} candidates ranked`, 'success');
    return computed;
  };

  const updateMatchStatus = async (matchId: string, status: MatchCandidate['status']) => {
    const targetMatch = store.potentialMatches.find((m) => m.id === matchId);
    if (!targetMatch) return;

    const updatedAt = new Date().toISOString();
    if (!isExplicitDemo) {
      const patched = await patchOnBackend('potentialMatches', matchId, { status });
      if (!patched && isFirebaseConfigured && user) {
        await updateFirestoreDoc('potentialMatches', matchId, { status });
      }
    }

    updateStore((s) => {
      let nextMissing = s.missingPersons;
      let nextFound = s.foundPersons;
      let nextLost = s.lostAssets;
      let nextFoundAssets = s.foundAssets;

      if (targetMatch.matchType === 'missing-found') {
        const newMissingStatus: CaseStatus =
          status === 'Confirmed Reunification'
            ? 'Reunited'
            : status === 'Under verification'
            ? 'Under verification'
            : 'Potential match';
        nextMissing = s.missingPersons.map((m) =>
          m.id === targetMatch.sourceId ? { ...m, status: newMissingStatus, updatedAt } : m
        );
        if (status === 'Confirmed Reunification') {
          nextFound = s.foundPersons.map((f) =>
            f.id === targetMatch.targetId ? { ...f, status: 'Reunited', updatedAt } : f
          );
        }
      } else if (targetMatch.matchType === 'asset-asset' && status === 'Confirmed Reunification') {
        nextLost = s.lostAssets.map((a) => (a.id === targetMatch.sourceId ? { ...a, status: 'Returned' } : a));
        nextFoundAssets = s.foundAssets.map((a) => (a.id === targetMatch.targetId ? { ...a, status: 'Returned' } : a));
      }

      return {
        ...s,
        missingPersons: nextMissing,
        foundPersons: nextFound,
        lostAssets: nextLost,
        foundAssets: nextFoundAssets,
        potentialMatches: s.potentialMatches.map((m) => (m.id === matchId ? { ...m, status } : m))
      };
    });

    if (status === 'Confirmed Reunification') {
      await addNotification({
        userId: isAdmin ? 'ALL' : user?.uid || 'ALL',
        title: `Case Reunited / Resolved: ${targetMatch.sourceCaseId}`,
        message: `Verified responder confirmed reunification between ${targetMatch.sourceCaseId} and ${targetMatch.targetCaseId}.`,
        caseId: targetMatch.sourceCaseId,
        route: '/missing',
        type: 'status'
      });
    }
    pushToast(`Match status updated to "${status}"`, 'success');
  };

  const createDisaster: AppContextValue['createDisaster'] = async (input) => {
    const id = `dis-${Date.now()}`;
    const record: DisasterEvent = { ...input, id, isDemo: isExplicitDemo };
    if (!isExplicitDemo) {
      const created = await persistToBackend<DisasterEvent>('disasters', record);
      if (!created && isFirebaseConfigured && user) {
        await persistDocument('disasters', record, id);
      }
    }
    updateStore((s) => ({ ...s, disasters: [record, ...s.disasters] }));
    pushToast(`Disaster event "${record.name}" created`, 'success');
    return record;
  };

  const saveVolunteerProfile = async (profile: Omit<VolunteerProfile, 'uid' | 'verified'>) => {
    const uid = user?.uid || `vol-${Date.now()}`;
    const record: VolunteerProfile = {
      ...profile,
      uid,
      verified: Boolean(user?.verified),
      isDemo: isExplicitDemo
    };
    if (!isExplicitDemo) {
      const created = await persistToBackend<VolunteerProfile>('volunteers', { ...record, id: uid });
      if (!created && isFirebaseConfigured && user) {
        await persistDocument('volunteers', record, uid);
      }
    }
    updateStore((s) => {
      const exists = s.volunteers.some((v) => v.uid === uid);
      return {
        ...s,
        volunteers: exists ? s.volunteers.map((v) => (v.uid === uid ? record : v)) : [record, ...s.volunteers]
      };
    });
    pushToast('Volunteer profile saved', 'success');
  };

  const createTask: AppContextValue['createTask'] = async (task) => {
    const record: ResponseTask = {
      ...task,
      id: `task-${Date.now()}`,
      status: 'Assigned',
      createdAt: new Date().toISOString(),
      isDemo: isExplicitDemo
    };
    if (!isExplicitDemo) {
      const created = await persistToBackend<ResponseTask>('responseTasks', record);
      if (created?.id) {
        record.id = created.id;
      } else if (isFirebaseConfigured && user) {
        record.id = await persistDocument('responseTasks', record);
      }
    }
    updateStore((s) => ({ ...s, responseTasks: [record, ...s.responseTasks] }));
    await addNotification({
      userId: task.assignedTo,
      title: `New Task Assigned: ${task.type}`,
      message: `${task.title} (${task.location})`,
      caseId: task.relatedCaseId,
      route: '/volunteers',
      type: 'task'
    });
    pushToast('Task assigned to volunteer/responder', 'success');
  };

  const updateTaskStatus = async (id: string, status: ResponseTask['status']) => {
    if (!isExplicitDemo) {
      const patched = await patchOnBackend('responseTasks', id, { status });
      if (!patched && isFirebaseConfigured && user) {
        await updateFirestoreDoc('responseTasks', id, { status });
      }
    }
    updateStore((s) => ({
      ...s,
      responseTasks: s.responseTasks.map((t) => (t.id === id ? { ...t, status } : t))
    }));
    pushToast(`Task marked ${status}`, 'success');
  };

  const verifyResponder = async (uid: string, role: UserRole, verified: boolean) => {
    if (!isAdmin) return;
    if (!isExplicitDemo) {
      const apiRes = await apiRequest('/api/admin', {
        method: 'PATCH',
        body: JSON.stringify({ action: 'verify-responder', uid, role, verified })
      });
      if (!apiRes && isFirebaseConfigured) {
        await updateFirestoreDoc('users', uid, { role, verified, updatedAt: new Date().toISOString() });
      }
    }
    const log: AuditLog = {
      id: `log-${Date.now()}`,
      actorId: user?.uid || 'admin',
      actorEmail: user?.email || 'admin',
      action: `VERIFY_ACCOUNT_${role.toUpperCase()}_${verified}`,
      targetId: uid,
      timestamp: new Date().toISOString(),
      isDemo: isExplicitDemo
    };
    if (!isExplicitDemo && !backendConnected && isFirebaseConfigured) {
      await persistDocument('auditLogs', log);
    }
    updateStore((s) => ({
      ...s,
      users: s.users.map((u) => (u.uid === uid ? { ...u, role, verified } : u)),
      auditLogs: [log, ...s.auditLogs]
    }));
    pushToast(`Updated account permissions (${role}, verified: ${verified})`, 'success');
  };

  const markNotificationRead = async (id: string) => {
    if (!isExplicitDemo) {
      const res = await apiRequest('/api/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ id })
      });
      if (!res && isFirebaseConfigured && user) {
        await updateFirestoreDoc('notifications', id, { read: true });
      }
    }
    updateStore((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    }));
  };

  const sendEmergencyBroadcast = async (title: string, message: string) => {
    if (!isAdmin) return;
    await addNotification({
      userId: 'ALL',
      title,
      message,
      route: '/disasters',
      type: 'emergency'
    });
    pushToast('Emergency broadcast sent to all active users', 'warning');
  };

  const deleteReport: AppContextValue['deleteReport'] = async (collectionName, id) => {
    if (!isExplicitDemo) {
      try {
        await apiRequestStrict(`/api/reports?collection=${encodeURIComponent(collectionName)}&id=${encodeURIComponent(id)}`, {
          method: 'DELETE'
        });
      } catch (err) {
        if (err instanceof ApiError && err.status !== 503) {
          pushToast(err.message, 'error');
          throw err;
        }
      }
    }
    updateStore((s) => ({
      ...s,
      missingPersons: collectionName === 'missingPersons' ? s.missingPersons.filter((x) => x.id !== id) : s.missingPersons,
      foundPersons: collectionName === 'foundPersons' ? s.foundPersons.filter((x) => x.id !== id) : s.foundPersons,
      lostAssets: collectionName === 'lostAssets' ? s.lostAssets.filter((x) => x.id !== id) : s.lostAssets,
      foundAssets: collectionName === 'foundAssets' ? s.foundAssets.filter((x) => x.id !== id) : s.foundAssets,
      restrictedRecoveryCases:
        collectionName === 'restrictedRecoveryCases'
          ? s.restrictedRecoveryCases.filter((x) => x.id !== id)
          : s.restrictedRecoveryCases
    }));
    pushToast('Report removed', 'success');
  };

  const resetDemoWorkspace = () => {
    const fresh = resetLocalDemoStore();
    setStore(fresh);
    pushToast('Demo dataset restored to initial hackathon state', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        user,
        authLoading,
        isDemoSession,
        language,
        setLanguage,
        lowBandwidth,
        setLowBandwidth,
        store,
        loadingData,
        toasts,
        pushToast,
        confirmState,
        askConfirm,
        closeConfirm,
        isAuthorizedResponder,
        isAdmin,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        loginDemoAccount,
        logout,
        resetPassword,
        updateOwnProfile,
        createMissingReport,
        updateMissingReport,
        createFoundReport,
        updateFoundStatus,
        createRestrictedCase,
        logRestrictedAccess,
        createAssetReport,
        runMatchingEngine,
        updateMatchStatus,
        createDisaster,
        saveVolunteerProfile,
        createTask,
        updateTaskStatus,
        verifyResponder,
        markNotificationRead,
        sendEmergencyBroadcast,
        deleteReport,
        resetDemoWorkspace
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
