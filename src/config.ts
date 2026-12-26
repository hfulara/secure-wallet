import Constants from 'expo-constants';

export const colors = {
  primary: '#38707f',
  ink: '#18343b',
  muted: '#71858a',
  background: '#f5f8f8',
  surface: '#ffffff',
  border: '#d8e3e5',
  danger: '#b3261e',
  success: '#1e8e3e',
};
export const ACCOUNT_CREATION_LIMIT = 5;
const configuredUnlimitedAccountOwnerUids =
  Constants.expoConfig?.extra?.unlimitedAccountOwnerUids;
export const unlimitedAccountOwnerUids = (
  (typeof configuredUnlimitedAccountOwnerUids === 'string'
    ? configuredUnlimitedAccountOwnerUids
    : process.env.EXPO_PUBLIC_UNLIMITED_ACCOUNT_UIDS) ?? ''
)
  .split(',')
  .map((uid: string) => uid.trim())
  .filter(Boolean);

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
