'use client';

import { useMemo, useEffect } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import type { User as AppUserType } from '@/lib/types';

type UserProfileData = Omit<AppUserType, keyof FirebaseUser>;

/**
 * Hook to get the fully enriched user object, combining Firebase Auth
 * user with the user's profile from Firestore. Auto-heals missing profiles.
 */
export function useAppUser() {
  const { user: firebaseUser, isUserLoading: isAuthLoading, userError: authError } = useUser();
  const db = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firebaseUser?.uid || !db) return null;
    return doc(db, 'users', firebaseUser.uid);
  }, [firebaseUser?.uid, db]);

  const { data: profileData, isLoading: isProfileLoading, error: profileError } = useDoc<UserProfileData>(userDocRef);

  // Auto-create document in Firestore if missing
  useEffect(() => {
    if (firebaseUser?.uid && db && !isProfileLoading && !profileData && !profileError) {
      const createDefaultProfile = async () => {
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          await setDoc(userRef, {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || 'Farmer',
            email: firebaseUser.email,
            language: 'en-IN',
            voiceEnabled: true,
            voiceSpeed: 1.0,
          }, { merge: true });
        } catch (err) {
          console.warn('Unable to auto-create user profile doc in Firestore:', err);
        }
      };
      createDefaultProfile();
    }
  }, [firebaseUser, db, isProfileLoading, profileData, profileError]);

  const user = useMemo<AppUserType | null>(() => {
    if (!firebaseUser) return null;

    if (profileData) {
      return { ...firebaseUser, ...profileData };
    }

    return {
      ...firebaseUser,
      language: 'en-IN',
      voiceEnabled: true,
      voiceSpeed: 1.0,
    };
  }, [firebaseUser, profileData]);

  return {
    user,
    isLoading: isAuthLoading || (!!firebaseUser && isProfileLoading && !profileError),
    error: authError || profileError,
  };
}
