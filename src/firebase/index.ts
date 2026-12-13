'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore'

export function initializeFirebase() {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    return {
      firebaseApp: null,
      auth: null,
      firestore: null,
    };
  }

  try {
    if (getApps().length) {
      const app = getApp();
      return getSdks(app);
    }

    const app = initializeApp(firebaseConfig);
    return getSdks(app);
  } catch (error) {
    console.warn('Firebase initialization skipped or failed:', error);
    return {
      firebaseApp: null,
      auth: null,
      firestore: null,
    };
  }
}

export function getSdks(firebaseApp: FirebaseApp) {
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore: getFirestore(firebaseApp)
  };
}

export * from './provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './errors';
export * from './error-emitter';
