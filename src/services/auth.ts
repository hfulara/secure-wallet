import { getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAuth, type Persistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseConfig } from '../config';

const getReactNativePersistence = () =>
  class {
    readonly type = 'LOCAL' as const;

    async _isAvailable(): Promise<boolean> {
      try {
        await AsyncStorage.setItem('__firebase_auth_available__', '1');
        await AsyncStorage.removeItem('__firebase_auth_available__');
        return true;
      } catch {
        return false;
      }
    }

    _set(key: string, value: unknown): Promise<void> {
      return AsyncStorage.setItem(key, JSON.stringify(value));
    }

    async _get<T>(key: string): Promise<T | null> {
      const value = await AsyncStorage.getItem(key);
      return value ? (JSON.parse(value) as T) : null;
    }

    _remove(key: string): Promise<void> {
      return AsyncStorage.removeItem(key);
    }

    _addListener(): void {}

    _removeListener(): void {}
  };

const isConfigured = Object.values(firebaseConfig).every(Boolean);
export const firebaseApp = isConfigured
  ? getApps().length
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const auth = firebaseApp
  ? initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence() as unknown as Persistence,
    })
  : null;

export const authIsConfigured = isConfigured;
