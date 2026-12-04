import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { BranchType, CashierType, UserType } from '@/shared/access/constants';

export interface AuthUser {
  id: string;
  fullname: string;
  email: string;
  employeeId?: string | null;
  telephone?: string;
  company: {
    id: string;
    name: string;
    useAccounting: boolean;
  } | null;
  branch: { id: string; name: string; type?: BranchType } | null;
  role: { id: string; name: string } | null;
  permissions: string[];
  userType?: UserType;
  cashierType: CashierType | null;
  location?: { id: string; name: string } | null;
  locationId?: string;
  locationName?: string;
}

export interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  sessionVersion: number;
  setAuth: (
    payload: { user: AuthUser; accessToken: string; refreshToken: string },
    options?: { renewing?: boolean },
  ) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  logout: () => void;
}

export const AUTH_STORAGE_KEY = 'vipex-auth-storage';

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      sessionVersion: 0,
      setAuth: ({ user, accessToken, refreshToken }, options) =>
        set((state) => ({
          user: {
            ...user,
            cashierType: user.cashierType ?? null,
          },
          accessToken,
          refreshToken,
          isAuthenticated: true,
          sessionVersion: options?.renewing ? state.sessionVersion : state.sessionVersion + 1,
        })),
      updateUser: (patch) =>
        set((state) => (state.user ? { user: { ...state.user, ...patch } } : state)),
      logout: () =>
        set((state) => ({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          sessionVersion: state.sessionVersion + 1,
        })),
    }),
    { name: AUTH_STORAGE_KEY },
  ),
);
