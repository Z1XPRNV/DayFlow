import type { User, Session, AuthChangeEvent } from '@supabase/supabase-js';
import { generateUUID } from './utils';

// Local storage keys for mock multi-user simulation
const MOCK_USERS_KEY = 'zeninflow_mock_auth_users';
const MOCK_SESSION_KEY = 'zeninflow_mock_auth_session';

interface StoredMockUser {
  id: string;
  email: string;
  passwordHash: string;
  created_at: string;
  user_metadata: {
    display_name?: string;
    avatar_url?: string;
  };
}

// Helpers
function getStoredUsers(): StoredMockUser[] {
  try {
    const raw = localStorage.getItem(MOCK_USERS_KEY) || localStorage.getItem('dayflow_mock_auth_users');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredMockUser[]) {
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
}

function getStoredSession(): Session | null {
  try {
    const raw = localStorage.getItem(MOCK_SESSION_KEY) || localStorage.getItem('dayflow_mock_auth_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStoredSession(session: Session | null) {
  if (session) {
    localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(MOCK_SESSION_KEY);
    localStorage.removeItem('dayflow_mock_auth_session');
  }
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(36);
}

type AuthCallback = (event: AuthChangeEvent, session: Session | null) => void;
const authSubscribers: Set<AuthCallback> = new Set();

function notifyAuthChange(event: AuthChangeEvent, session: Session | null) {
  authSubscribers.forEach(cb => cb(event, session));
}

// Mock Table Data Store isolated strictly by user_id
function getTableData(userId: string, table: string): any[] {
  try {
    const raw = localStorage.getItem(`zeninflow_db_${userId}_${table}`) || localStorage.getItem(`dayflow_db_${userId}_${table}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTableData(userId: string, table: string, data: any[]) {
  localStorage.setItem(`zeninflow_db_${userId}_${table}`, JSON.stringify(data));
}

export const mockSupabase = {
  auth: {
    async getSession(): Promise<{ data: { session: Session | null }; error: any }> {
      const session = getStoredSession();
      return { data: { session }, error: null };
    },

    async getUser(): Promise<{ data: { user: User | null }; error: any }> {
      const session = getStoredSession();
      return { data: { user: session?.user || null }, error: null };
    },

    async signUp({ email, password, options }: { email: string; password: string; options?: { data?: any } }): Promise<{ data: { user: User | null; session: Session | null }; error: any }> {
      const users = getStoredUsers();
      const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        return { data: { user: null, session: null }, error: { message: 'User already registered with this email' } };
      }

      const userId = generateUUID();
      const newUser: StoredMockUser = {
        id: userId,
        email: email.toLowerCase(),
        passwordHash: simpleHash(password),
        created_at: new Date().toISOString(),
        user_metadata: options?.data || {},
      };

      users.push(newUser);
      saveStoredUsers(users);

      const user: User = {
        id: userId,
        app_metadata: {},
        user_metadata: newUser.user_metadata,
        aud: 'authenticated',
        created_at: newUser.created_at,
        email: newUser.email,
        phone: '',
        role: 'authenticated',
        updated_at: newUser.created_at,
      };

      const session: Session = {
        access_token: 'mock_token_' + generateUUID(),
        refresh_token: 'mock_refresh_' + generateUUID(),
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user,
      };

      // Initialize clean profile for this user
      saveTableData(userId, 'profiles', [{
        id: userId,
        display_name: options?.data?.display_name || email.split('@')[0],
        avatar_url: null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        date_format: 'YYYY-MM-DD',
        time_format: '24h',
        theme: 'dark',
        working_hours_start: '09:00',
        working_hours_end: '17:00',
        energy_pattern: 'morning',
        onboarding_completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }]);

      saveStoredSession(session);
      notifyAuthChange('SIGNED_IN', session);

      return { data: { user, session }, error: null };
    },

    async signInWithPassword({ email, password }: { email: string; password: string }): Promise<{ data: { user: User | null; session: Session | null }; error: any }> {
      const users = getStoredUsers();
      const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      
      if (!existing || existing.passwordHash !== simpleHash(password)) {
        return { data: { user: null, session: null }, error: { message: 'Invalid email or password' } };
      }

      const user: User = {
        id: existing.id,
        app_metadata: {},
        user_metadata: existing.user_metadata,
        aud: 'authenticated',
        created_at: existing.created_at,
        email: existing.email,
        phone: '',
        role: 'authenticated',
        updated_at: new Date().toISOString(),
      };

      const session: Session = {
        access_token: 'mock_token_' + generateUUID(),
        refresh_token: 'mock_refresh_' + generateUUID(),
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user,
      };

      saveStoredSession(session);
      notifyAuthChange('SIGNED_IN', session);

      return { data: { user, session }, error: null };
    },

    async signOut(): Promise<{ error: any }> {
      saveStoredSession(null);
      notifyAuthChange('SIGNED_OUT', null);
      return { error: null };
    },

    async resetPasswordForEmail(email: string): Promise<{ data: any; error: any }> {
      const users = getStoredUsers();
      const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!existing) {
        return { data: {}, error: null };
      }
      return { data: {}, error: null };
    },

    async updateUser({ password, data }: { password?: string; data?: any }): Promise<{ data: { user: User | null }; error: any }> {
      const session = getStoredSession();
      if (!session) return { data: { user: null }, error: { message: 'Not authenticated' } };

      const users = getStoredUsers();
      const idx = users.findIndex(u => u.id === session.user.id);
      if (idx !== -1) {
        if (password) users[idx].passwordHash = simpleHash(password);
        if (data) users[idx].user_metadata = { ...users[idx].user_metadata, ...data };
        saveStoredUsers(users);
        session.user.user_metadata = users[idx].user_metadata;
        saveStoredSession(session);
        notifyAuthChange('USER_UPDATED', session);
        return { data: { user: session.user }, error: null };
      }

      return { data: { user: null }, error: { message: 'User not found' } };
    },

    onAuthStateChange(callback: AuthCallback) {
      authSubscribers.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe() {
              authSubscribers.delete(callback);
            },
          },
        },
      };
    },
  },

  from(table: string) {
    const session = getStoredSession();
    const currentUserId = session?.user?.id || 'anonymous';

    return {
      select(_columns = '*') {
        const filters: Array<(item: any) => boolean> = [];
        let orderKey: string | null = null;
        let orderAsc = true;

        const queryObj: any = {
          eq(column: string, value: any) {
            filters.push(item => item[column] === value);
            return queryObj;
          },
          order(column: string, { ascending = true }: { ascending?: boolean } = {}) {
            orderKey = column;
            orderAsc = ascending;
            return queryObj;
          },
          then(onfulfilled?: (res: { data: any[]; error: any }) => any, onrejected?: (reason: any) => any) {
            try {
              let rows = getTableData(currentUserId, table);
              for (const f of filters) {
                rows = rows.filter(f);
              }
              if (orderKey) {
                rows.sort((a, b) => {
                  const va = a[orderKey!];
                  const vb = b[orderKey!];
                  if (va < vb) return orderAsc ? -1 : 1;
                  if (va > vb) return orderAsc ? 1 : -1;
                  return 0;
                });
              }
              const res = { data: JSON.parse(JSON.stringify(rows)), error: null };
              return Promise.resolve(typeof onfulfilled === 'function' ? onfulfilled(res) : res);
            } catch (err) {
              if (typeof onrejected === 'function') return Promise.resolve(onrejected(err));
              return Promise.reject(err);
            }
          },
        };
        return queryObj;
      },

      insert(values: any | any[]) {
        const rows = getTableData(currentUserId, table);
        const toInsert = Array.isArray(values) ? values : [values];
        const insertedWithIds = toInsert.map(item => ({
          ...item,
          id: (item.id && typeof item.id === 'string' && item.id.length === 36 && item.id.includes('-')) ? item.id : generateUUID(),
          user_id: currentUserId,
          created_at: item.created_at || new Date().toISOString(),
        }));

        rows.push(...insertedWithIds);
        saveTableData(currentUserId, table, rows);
        const result = { data: Array.isArray(values) ? insertedWithIds : insertedWithIds[0], error: null };

        return {
          select() {
            return {
              then(onfulfilled?: (res: any) => any, onrejected?: (reason: any) => any) {
                try {
                  return Promise.resolve(typeof onfulfilled === 'function' ? onfulfilled(result) : result);
                } catch (err) {
                  if (typeof onrejected === 'function') return Promise.resolve(onrejected(err));
                  return Promise.reject(err);
                }
              }
            };
          },
          then(onfulfilled?: (res: any) => any, onrejected?: (reason: any) => any) {
            try {
              return Promise.resolve(typeof onfulfilled === 'function' ? onfulfilled(result) : result);
            } catch (err) {
              if (typeof onrejected === 'function') return Promise.resolve(onrejected(err));
              return Promise.reject(err);
            }
          }
        };
      },

      update(updates: any) {
        const filters: Array<(item: any) => boolean> = [];

        const queryObj: any = {
          eq(column: string, value: any) {
            filters.push(item => item[column] === value);
            return queryObj;
          },
          then(onfulfilled?: (res: { data: any; error: any }) => any, onrejected?: (reason: any) => any) {
            try {
              let rows = getTableData(currentUserId, table);
              let updatedCount = 0;
              rows = rows.map(item => {
                const matches = filters.every(f => f(item));
                if (matches) {
                  updatedCount++;
                  return { ...item, ...updates, updated_at: new Date().toISOString() };
                }
                return item;
              });
              saveTableData(currentUserId, table, rows);
              const res = { data: { count: updatedCount }, error: null };
              return Promise.resolve(typeof onfulfilled === 'function' ? onfulfilled(res) : res);
            } catch (err) {
              if (typeof onrejected === 'function') return Promise.resolve(onrejected(err));
              return Promise.reject(err);
            }
          },
        };
        return queryObj;
      },

      delete() {
        const filters: Array<(item: any) => boolean> = [];

        const queryObj: any = {
          eq(column: string, value: any) {
            filters.push(item => item[column] === value);
            return queryObj;
          },
          then(onfulfilled?: (res: { data: any; error: any }) => any, onrejected?: (reason: any) => any) {
            try {
              let rows = getTableData(currentUserId, table);
              const beforeCount = rows.length;
              rows = rows.filter(item => !filters.every(f => f(item)));
              saveTableData(currentUserId, table, rows);
              const res = { data: { count: beforeCount - rows.length }, error: null };
              return Promise.resolve(typeof onfulfilled === 'function' ? onfulfilled(res) : res);
            } catch (err) {
              if (typeof onrejected === 'function') return Promise.resolve(onrejected(err));
              return Promise.reject(err);
            }
          },
        };
        return queryObj;
      },
    };
  },
};
