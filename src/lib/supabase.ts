import 'react-native-url-polyfill/auto';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

// Hermes has no WebCrypto. Without these, supabase PKCE falls back to Math.random and a "plain" challenge.
type MinimalCrypto = {
  getRandomValues?: typeof Crypto.getRandomValues;
  subtle?: { digest: (algorithm: string, data: BufferSource) => Promise<ArrayBuffer> };
};
const g = globalThis as unknown as { crypto?: MinimalCrypto };
g.crypto ??= {};
g.crypto.getRandomValues ??= Crypto.getRandomValues;
g.crypto.subtle ??= {
  digest: (algorithm, data) => {
    if (algorithm !== 'SHA-256') throw new Error(`Unsupported digest: ${algorithm}`);
    return Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data);
  },
};

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.');
}

// SecureStore values are capped (~2 KB on some platforms); sessions can exceed that, so chunk them.
const CHUNK = 1800;
const safeKey = (k: string) => k.replace(/[^\w.-]/g, '_');

const secureStorage: SupportedStorage = {
  async getItem(k) {
    const count = await SecureStore.getItemAsync(`${safeKey(k)}.n`);
    if (!count) return null;
    const parts = await Promise.all(
      Array.from({ length: Number(count) }, (_, i) => SecureStore.getItemAsync(`${safeKey(k)}.${i}`)),
    );
    return parts.some((p) => p === null) ? null : parts.join('');
  },
  async setItem(k, value) {
    await secureStorage.removeItem(k);
    const n = Math.ceil(value.length / CHUNK);
    for (let i = 0; i < n; i++) {
      await SecureStore.setItemAsync(`${safeKey(k)}.${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK));
    }
    await SecureStore.setItemAsync(`${safeKey(k)}.n`, String(n));
  },
  async removeItem(k) {
    const count = Number((await SecureStore.getItemAsync(`${safeKey(k)}.n`)) ?? 0);
    await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(`${safeKey(k)}.${i}`)));
    await SecureStore.deleteItemAsync(`${safeKey(k)}.n`);
  },
};

export const supabase = createClient(url, key, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});

// Refresh tokens only while the app is in the foreground.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
