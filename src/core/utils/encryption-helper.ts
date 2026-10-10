import {
  AESEncryptionKey,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
  getRandomBytesAsync,
} from 'expo-crypto';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const PAYLOAD_VERSION = 'HFV3';
const PASSPHRASE_STORAGE_PREFIX = 'securewallet_vault_passphrase_';
const DERIVED_KEYS_STORAGE_PREFIX = 'securewallet_vault_derived_keys_';
const DEFAULT_PBKDF2_ITERATIONS = 100_000;
const MIN_PBKDF2_ITERATIONS = 100_000;
const MAX_PBKDF2_ITERATIONS = 1_000_000;
const MIN_PASSPHRASE_LENGTH = 12;
const SALT_LENGTH = 16;
const MAX_PERSISTED_DERIVED_KEYS = 16;

type SessionEncryptionCache = {
  salt?: Promise<Uint8Array>;
  keys: Map<string, Promise<AESEncryptionKey>>;
};

export interface EncryptionOptions {
  pbkdf2Iterations?: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';

  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));

    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);

  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

function stringToBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);

  return bytesToBase64(bytes);
}

function base64ToString(base64: string): string {
  const bytes = base64ToBytes(base64);

  return new TextDecoder().decode(bytes);
}

class EncryptionHelper {
  private static instance: EncryptionHelper;
  private readonly sessionPassphrases = new Map<string, string>();
  private readonly sessionEncryptionCaches = new Map<
    string,
    SessionEncryptionCache
  >();

  private constructor() {}

  private getPassphraseStorageKey(ownerUid: string): string {
    if (!ownerUid.trim()) {
      throw new Error('A signed-in user is required to access the vault.');
    }

    return `${PASSPHRASE_STORAGE_PREFIX}${ownerUid}`;
  }

  private getDerivedKeysStorageKey(ownerUid: string): string {
    return `${DERIVED_KEYS_STORAGE_PREFIX}${ownerUid}`;
  }

  public async hasPassphrase(ownerUid: string): Promise<boolean> {
    const storageKey = this.getPassphraseStorageKey(ownerUid);
    if (Platform.OS === 'web') {
      return this.sessionPassphrases.has(storageKey);
    }

    const value = await SecureStore.getItemAsync(storageKey);

    return value !== null;
  }

  public async getPassphrase(ownerUid: string): Promise<string> {
    const storageKey = this.getPassphraseStorageKey(ownerUid);
    if (Platform.OS === 'web') {
      const passphrase = this.sessionPassphrases.get(storageKey);
      if (!passphrase) {
        throw new Error(
          'Enter your vault passphrase to use this browser session.',
        );
      }

      return passphrase;
    }

    const passphrase = await SecureStore.getItemAsync(storageKey);
    if (!passphrase) {
      throw new Error('Set your vault passphrase before using the vault.');
    }

    return passphrase;
  }

  public async setPassphrase(
    ownerUid: string,
    passphrase: string,
  ): Promise<void> {
    if (!passphrase || passphrase.length < MIN_PASSPHRASE_LENGTH) {
      throw new Error(
        `Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters long.`,
      );
    }

    const storageKey = this.getPassphraseStorageKey(ownerUid);
    if (Platform.OS === 'web') {
      this.sessionPassphrases.set(storageKey, passphrase);
      this.sessionEncryptionCaches.delete(ownerUid);
      return;
    }

    await SecureStore.deleteItemAsync(this.getDerivedKeysStorageKey(ownerUid));
    await SecureStore.setItemAsync(storageKey, passphrase, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    this.sessionEncryptionCaches.delete(ownerUid);
  }

  public static getInstance(): EncryptionHelper {
    if (!EncryptionHelper.instance) {
      EncryptionHelper.instance = new EncryptionHelper();
    }

    return EncryptionHelper.instance;
  }

  private async derivePassphraseKey(
    ownerUid: string,
    passphrase: string,
    salt: Uint8Array,
    iterations: number,
    onProgress?: (message: string) => void,
  ): Promise<AESEncryptionKey> {
    const derivationMessages = [
      `Deriving the encryption key with ${iterations.toLocaleString()} PBKDF2 rounds...`,
      'Combining your passphrase with the random vault salt...',
      'Applying the configured key-derivation rounds...',
      'Hardening the key against offline guessing...',
    ];
    let messageIndex = 0;
    onProgress?.(derivationMessages[messageIndex]);
    const progressTimer = onProgress
      ? setInterval(() => {
          messageIndex = (messageIndex + 1) % derivationMessages.length;
          onProgress(derivationMessages[messageIndex]);
        }, 10000)
      : undefined;

    let derivedKey: Uint8Array | undefined;
    try {
      derivedKey = await pbkdf2Async(sha256, passphrase, salt, {
        c: iterations,
        dkLen: 32,
        asyncTick: 10,
      });
      const key = await AESEncryptionKey.import(derivedKey);
      if (Platform.OS !== 'web') {
        try {
          await this.persistDerivedPassphraseKey(
            ownerUid,
            `${iterations}:${bytesToBase64(salt)}`,
            derivedKey,
          );
        } catch (error) {
          console.warn('Unable to persist the derived vault key:', error);
        }
      }
      onProgress?.('Importing the AES-256 encryption key...');
      return key;
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      derivedKey?.fill(0);
    }
  }

  private getSessionEncryptionCache(ownerUid: string): SessionEncryptionCache {
    let cache = this.sessionEncryptionCaches.get(ownerUid);
    if (!cache) {
      cache = { keys: new Map() };
      this.sessionEncryptionCaches.set(ownerUid, cache);
    }

    return cache;
  }

  private async getPersistedPassphraseKey(
    ownerUid: string,
    cacheKey: string,
  ): Promise<AESEncryptionKey | null> {
    if (Platform.OS === 'web') return null;

    try {
      const stored = await SecureStore.getItemAsync(
        this.getDerivedKeysStorageKey(ownerUid),
      );
      if (!stored) return null;

      const keys = JSON.parse(stored) as Record<string, unknown>;
      const encodedKey = keys[cacheKey];
      if (typeof encodedKey !== 'string') return null;

      const derivedKey = base64ToBytes(encodedKey);
      if (derivedKey.length !== 32) {
        derivedKey.fill(0);
        return null;
      }

      try {
        return await AESEncryptionKey.import(derivedKey);
      } finally {
        derivedKey.fill(0);
      }
    } catch (error) {
      console.warn('Unable to load a persisted vault key:', error);
      return null;
    }
  }

  private async persistDerivedPassphraseKey(
    ownerUid: string,
    cacheKey: string,
    derivedKey: Uint8Array,
  ): Promise<void> {
    const storageKey = this.getDerivedKeysStorageKey(ownerUid);
    const stored = await SecureStore.getItemAsync(storageKey);
    let keys: Record<string, string> = {};

    if (stored) {
      try {
        keys = JSON.parse(stored) as Record<string, string>;
      } catch {
        keys = {};
      }
    }

    keys[cacheKey] = bytesToBase64(derivedKey);
    const boundedKeys = Object.fromEntries(
      Object.entries(keys).slice(-MAX_PERSISTED_DERIVED_KEYS),
    );
    await SecureStore.setItemAsync(storageKey, JSON.stringify(boundedKeys), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }

  public clearSessionKeys(ownerUid: string): void {
    this.sessionEncryptionCaches.delete(ownerUid);
  }

  private async getSessionSalt(ownerUid: string): Promise<Uint8Array> {
    const cache = this.getSessionEncryptionCache(ownerUid);
    if (!cache.salt) {
      cache.salt = getRandomBytesAsync(SALT_LENGTH).catch((error) => {
        cache.salt = undefined;
        throw error;
      });
    }

    return cache.salt;
  }

  private async getCachedPassphraseKey(
    ownerUid: string,
    passphrase: string,
    salt: Uint8Array,
    iterations: number,
    onProgress?: (message: string) => void,
  ): Promise<AESEncryptionKey> {
    const cache = this.getSessionEncryptionCache(ownerUid);
    const cacheKey = `${iterations}:${bytesToBase64(salt)}`;
    let keyPromise = cache.keys.get(cacheKey);
    if (!keyPromise) {
      keyPromise = (async () => {
        const persistedKey = await this.getPersistedPassphraseKey(
          ownerUid,
          cacheKey,
        );
        if (persistedKey) return persistedKey;

        return this.derivePassphraseKey(
          ownerUid,
          passphrase,
          salt,
          iterations,
          onProgress,
        );
      })();
      cache.keys.set(cacheKey, keyPromise);
    }

    try {
      return await keyPromise;
    } catch (error) {
      cache.keys.delete(cacheKey);
      throw error;
    }
  }

  public async prepareEncryption(
    ownerUid: string,
    onProgress?: (message: string) => void,
  ): Promise<void> {
    const passphrase = await this.getPassphrase(ownerUid);
    const cache = this.getSessionEncryptionCache(ownerUid);
    const saltIsReady = Boolean(cache.salt);
    if (!saltIsReady) onProgress?.('Generating a random vault salt...');
    const salt = await this.getSessionSalt(ownerUid);
    const cacheKey = `${DEFAULT_PBKDF2_ITERATIONS}:${bytesToBase64(salt)}`;
    const keyIsReady = cache.keys.has(cacheKey);
    onProgress?.(
      keyIsReady
        ? 'Reusing the prepared vault key...'
        : `Deriving the encryption key with ${DEFAULT_PBKDF2_ITERATIONS.toLocaleString()} PBKDF2 rounds...`,
    );
    await this.getCachedPassphraseKey(
      ownerUid,
      passphrase,
      salt,
      DEFAULT_PBKDF2_ITERATIONS,
      onProgress,
    );
    onProgress?.('Encryption key is ready.');
  }

  public async prepareDecryption(
    ownerUid: string,
    encryptedValues: readonly string[],
    onProgress?: (message: string) => void,
  ): Promise<void> {
    const passphrase = await this.getPassphrase(ownerUid);
    const existingKeys = new Map<
      string,
      { iterations: number; salt: Uint8Array }
    >();

    for (const encryptedValue of encryptedValues) {
      if (typeof encryptedValue !== 'string' || !encryptedValue) continue;
      const parts = encryptedValue.split('.');
      const [version, iterationsValue, saltBase64] = parts;
      if (version !== PAYLOAD_VERSION) continue;
      if (parts.length !== 4 || !iterationsValue || !saltBase64) {
        throw new Error('Invalid encrypted payload format.');
      }

      const iterations = Number(iterationsValue);
      this.validateIterations(iterations);
      const salt = base64ToBytes(saltBase64);
      if (salt.length !== SALT_LENGTH) {
        throw new Error('Invalid encrypted payload salt.');
      }

      existingKeys.set(`${iterations}:${saltBase64}`, { iterations, salt });
    }

    const totalKeys = existingKeys.size;
    if (totalKeys === 0) {
      onProgress?.('No existing account keys need preparation.');
      return;
    }

    let preparedKeys = 0;
    for (const { iterations, salt } of existingKeys.values()) {
      preparedKeys++;
      onProgress?.(`Preparing account key ${preparedKeys} of ${totalKeys}...`);
      await this.getCachedPassphraseKey(
        ownerUid,
        passphrase,
        salt,
        iterations,
        onProgress,
      );
    }
  }

  /**
   * Encrypts text using AES-256-GCM.
   *
   * A new random 12-byte nonce is generated
   * automatically for every encryption operation.
   *
   * Returned value:
   *
   * HFV3.<iterations>.<base64(salt)>.<base64(iv + ciphertext + authentication-tag)>
   */
  public async encryptText(
    plainText: string,
    ownerUid: string,
    options: EncryptionOptions = {},
  ): Promise<string> {
    if (!plainText) {
      throw new Error('Cannot encrypt empty text.');
    }
    try {
      const passphrase = await this.getPassphrase(ownerUid);
      const iterations = options.pbkdf2Iterations ?? DEFAULT_PBKDF2_ITERATIONS;
      this.validateIterations(iterations);
      const salt = await this.getSessionSalt(ownerUid);
      const saltBase64 = bytesToBase64(salt);
      const key = await this.getCachedPassphraseKey(
        ownerUid,
        passphrase,
        salt,
        iterations,
      );
      const additionalData = new TextEncoder().encode(
        `${PAYLOAD_VERSION}.${iterations}.${saltBase64}`,
      );

      const plainTextBase64 = stringToBase64(plainText);

      const sealedData = await aesEncryptAsync(plainTextBase64, key, {
        // AES-GCM recommended nonce size
        nonce: {
          length: 12,
        },

        // 128-bit authentication tag
        tagLength: 16,
        additionalData,
      });

      const combinedBase64 = (await sealedData.combined('base64')) as string;

      return `${PAYLOAD_VERSION}.${iterations}.${saltBase64}.${combinedBase64}`;
    } catch (error) {
      console.error('Encryption operation failed:', error);
      throw error instanceof Error
        ? error
        : new Error('Encryption operation failed.');
    }
  }

  /**
   * Decrypts an encrypted value produced by encryptText().
   */
  public async decryptText(
    encryptedText: string,
    ownerUid: string,
  ): Promise<string> {
    if (!encryptedText) {
      throw new Error('Encrypted text cannot be empty.');
    }

    const parts = encryptedText.split('.');
    const [version, iterationsValue, saltBase64, combinedBase64] = parts;
    if (version !== PAYLOAD_VERSION || parts.length !== 4) {
      throw new Error(`Unsupported or invalid encryption version: ${version}`);
    }
    if (!iterationsValue || !saltBase64 || !combinedBase64) {
      throw new Error('Invalid encrypted payload format.');
    }
    const passphrase = await this.getPassphrase(ownerUid);

    const iterations = Number(iterationsValue);
    this.validateIterations(iterations);

    return this.decryptPassphrasePayload(
      saltBase64,
      combinedBase64,
      ownerUid,
      passphrase,
      iterations,
      `${PAYLOAD_VERSION}.${iterationsValue}.${saltBase64}`,
    );
  }

  private validateIterations(iterations: number): void {
    if (
      !Number.isInteger(iterations) ||
      iterations < MIN_PBKDF2_ITERATIONS ||
      iterations > MAX_PBKDF2_ITERATIONS
    ) {
      throw new Error(
        `PBKDF2 iterations must be between ${MIN_PBKDF2_ITERATIONS} and ${MAX_PBKDF2_ITERATIONS}.`,
      );
    }
  }

  private async decryptPassphrasePayload(
    saltBase64: string,
    combinedBase64: string,
    ownerUid: string,
    passphrase: string,
    iterations: number,
    additionalData: string,
  ): Promise<string> {
    const salt = base64ToBytes(saltBase64);
    if (salt.length !== SALT_LENGTH) {
      throw new Error('Invalid encrypted payload salt.');
    }

    const combined = base64ToBytes(combinedBase64);
    const ivLength = 12;
    const tagLength = 16;
    if (combined.length <= ivLength + tagLength) {
      throw new Error('Invalid encrypted payload length.');
    }

    const iv = combined.slice(0, ivLength);
    const ciphertext = combined.slice(ivLength, -tagLength);
    const tag = combined.slice(-tagLength);
    const key = await this.getCachedPassphraseKey(
      ownerUid,
      passphrase,
      salt,
      iterations,
    );
    const sealedData = AESSealedData.fromParts(iv, ciphertext, tag);
    const decryptedBase64 = (await aesDecryptAsync(sealedData, key, {
      output: 'base64',
      additionalData: new TextEncoder().encode(additionalData),
    })) as string;

    return base64ToString(decryptedBase64);
  }
}

export default EncryptionHelper.getInstance();
