'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { SessionUser } from '@/types/auth';
import { auth } from '@/lib/firebase/client';
import { signInWithCustomToken, signOut as firebaseSignOut } from 'firebase/auth';
import { useRouter } from '@/i18n/routing';

interface AuthContextType {
  user: SessionUser | null;
  loading: boolean;
  login: (mobile: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (mobile: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'INVALID_CREDENTIALS' };
      }

      // If Firebase custom token is returned, sign in on the client SDK
      if (data.customToken) {
        try {
          await signInWithCustomToken(auth, data.customToken);
        } catch (tokenErr) {
          console.warn('Could not sign in with custom token on client:', tokenErr);
        }
      }

      setUser(data.user);
      return { success: true };
    } catch (err: any) {
      console.error('Login request error:', err);
      return { success: false, error: 'SERVER_ERROR' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      await firebaseSignOut(auth).catch(() => {});
      setUser(null);
      router.push('/auth/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
