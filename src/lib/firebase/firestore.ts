'use client';

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { DEFAULT_ENABLED_THEORIES, DEFAULT_THEORY_WEIGHTS } from '../engine/registry';
import { AlertRule, JournalEntry, UserPreferences, UserProfileData } from '../types/user';
import { db, isFirebaseConfigured } from './client';

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  gpuTier: 'auto',
  defaultTimeframe: '1h',
  defaultMarket: 'ALL',
  accountSizeUsd: 10000,
  riskPercent: 1.0,
  theoryWeights: DEFAULT_THEORY_WEIGHTS,
  enabledTheories: DEFAULT_ENABLED_THEORIES,
};

export function createDefaultProfile(
  uid: string,
  email: string | null = null,
  displayName: string | null = null
): UserProfileData {
  return {
    uid,
    email,
    displayName,
    watchlist: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT'],
    alerts: [],
    journal: [],
    preferences: DEFAULT_USER_PREFERENCES,
    updatedAt: Date.now(),
  };
}

export async function loadUserProfile(
  uid: string,
  email: string | null,
  displayName: string | null
): Promise<UserProfileData> {
  if (!isFirebaseConfigured || !db) {
    return createDefaultProfile(uid, email, displayName);
  }
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const fresh = createDefaultProfile(uid, email, displayName);
    await setDoc(ref, fresh);
    return fresh;
  }
  const data = snap.data() as Partial<UserProfileData>;
  return {
    ...createDefaultProfile(uid, email, displayName),
    ...data,
    preferences: {
      ...DEFAULT_USER_PREFERENCES,
      ...(data.preferences ?? {}),
    },
  };
}

export async function saveUserProfile(profile: UserProfileData): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, 'users', profile.uid);
  await setDoc(ref, { ...profile, updatedAt: Date.now() }, { merge: true });
}

export async function updateWatchlist(uid: string, watchlist: string[]): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, 'users', uid), { watchlist, updatedAt: Date.now() }, { merge: true });
}

export async function updateAlerts(uid: string, alerts: AlertRule[]): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, 'users', uid), { alerts, updatedAt: Date.now() }, { merge: true });
}

export async function updateJournal(uid: string, journal: JournalEntry[]): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, 'users', uid), { journal, updatedAt: Date.now() }, { merge: true });
}

export async function updatePreferences(uid: string, preferences: UserPreferences): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, 'users', uid), { preferences, updatedAt: Date.now() }, { merge: true });
}
