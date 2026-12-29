import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { authService } from '@/services/mockAuthService';
import type {
  PrivacySettings,
  ProfileUpdateInput,
  SignInInput,
  SignUpInput,
  User,
} from '@/types/chat';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  signIn: (input: SignInInput) => Promise<User>;
  signUp: (input: SignUpInput) => Promise<User>;
  updateProfile: (input: ProfileUpdateInput) => Promise<User>;
  updatePrivacy: (privacy: PrivacySettings) => Promise<User>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService
      .getCurrentUser()
      .then((current) => {
        if (active) setUser(current);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const signedIn = await authService.signIn(input);
    setUser(signedIn);
    return signedIn;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const created = await authService.signUp(input);
    setUser(created);
    return created;
  }, []);

  const updateProfile = useCallback(
    async (input: ProfileUpdateInput) => {
      if (!user) {
        throw new Error('You must be signed in to update your profile.');
      }
      const updated = await authService.updateProfile(user.id, input);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const updatePrivacy = useCallback(
    async (privacy: PrivacySettings) => {
      if (!user) {
        throw new Error('You must be signed in to update privacy settings.');
      }
      const updated = await authService.updatePrivacy(user.id, privacy);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      signIn,
      signUp,
      updateProfile,
      updatePrivacy,
      signOut,
    }),
    [user, isLoading, signIn, signUp, updateProfile, updatePrivacy, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
