import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth } from '../../services/auth';

export type AuthListener = (user: User | null) => void;

export function subscribeToAuth(listener: AuthListener): () => void {
  if (!auth) {
    listener(null);
    return () => undefined;
  }

  return onAuthStateChanged(auth, listener);
}

export async function signIn(email: string, password: string): Promise<void> {
  if (!auth) throw new Error('Firebase is not configured.');
  await signInWithEmailAndPassword(auth, email, password).then(() => undefined);
}

export async function resetPassword(email: string): Promise<void> {
  if (!auth) throw new Error('Firebase is not configured.');
  await sendPasswordResetEmail(auth, email);
}

export async function register(
  username: string,
  email: string,
  password: string,
): Promise<void> {
  if (!auth) throw new Error('Firebase is not configured.');
  const credentials = await createUserWithEmailAndPassword(
    auth,
    email,
    password,
  );
  await updateProfile(credentials.user, { displayName: username });
}

export function logout(): Promise<void> {
  return auth ? signOut(auth) : Promise.resolve();
}
