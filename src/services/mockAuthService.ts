import AsyncStorage from '@react-native-async-storage/async-storage';

import type { IAuthService } from '@/services/contracts';
import {
  AVATAR_PALETTE,
  SEED_DEMO_ACCOUNT,
  type StoredMockAccount,
} from '@/services/mockData';
import type { SignInInput, SignUpInput, User } from '@/types/chat';

const ACCOUNTS_KEY = 'chime.mock.accounts.v1';
const SESSION_KEY = 'chime.mock.session.v1';

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const normalizeUsername = (username: string) =>
  username.trim().replace(/^@+/, '').toLowerCase();

async function readAccounts(): Promise<StoredMockAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      const initial = [SEED_DEMO_ACCOUNT];
      await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as StoredMockAccount[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [SEED_DEMO_ACCOUNT];
  } catch {
    return [SEED_DEMO_ACCOUNT];
  }
}

async function writeAccounts(accounts: StoredMockAccount[]): Promise<void> {
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export class MockAuthService implements IAuthService {
  async getCurrentUser(): Promise<User | null> {
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  async signIn(input: SignInInput): Promise<User> {
    const email = normalizeEmail(input.email);
    const password = input.password;

    if (!email || !password) {
      throw new Error('Please enter both your email and password.');
    }

    const accounts = await readAccounts();
    const match = accounts.find(
      (account) => normalizeEmail(account.user.email) === email
    );

    if (!match || match.password !== password) {
      throw new Error('Invalid email or password. Try the demo account or sign up.');
    }

    const signedInUser: User = { ...match.user, isOnline: true };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(signedInUser));
    return signedInUser;
  }

  async signUp(input: SignUpInput): Promise<User> {
    const email = normalizeEmail(input.email);
    const displayName = input.displayName.trim();
    const username = normalizeUsername(input.username);
    const password = input.password;

    if (!displayName) {
      throw new Error('Please enter your display name.');
    }
    if (!username || !/^[a-z0-9_]{3,20}$/.test(username)) {
      throw new Error(
        'Username must be 3–20 characters (letters, numbers, or underscores).'
      );
    }
    if (!email || !email.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const accounts = await readAccounts();
    if (accounts.some((acc) => normalizeEmail(acc.user.email) === email)) {
      throw new Error('An account with this email already exists.');
    }
    if (accounts.some((acc) => acc.user.username === username)) {
      throw new Error(`@${username} is already taken.`);
    }

    const colorIndex = accounts.length % AVATAR_PALETTE.length;
    const newUser: User = {
      id: `user-${Date.now()}`,
      email,
      displayName,
      username,
      avatarColor: AVATAR_PALETTE[colorIndex],
      bio: 'Hey there! I am using Chime.',
      isOnline: true,
    };

    await writeAccounts([...accounts, { user: newUser, password }]);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
    return newUser;
  }

  async signOut(): Promise<void> {
    await AsyncStorage.removeItem(SESSION_KEY);
  }
}

export const authService: IAuthService = new MockAuthService();
