import AsyncStorage from '@react-native-async-storage/async-storage';
export async function readCache<T>(key: string): Promise<T | null> {
  const value = await AsyncStorage.getItem(key);
  return value ? (JSON.parse(value) as T) : null;
}
export function writeCache<T>(key: string, value: T): Promise<void> {
  return AsyncStorage.setItem(key, JSON.stringify(value));
}
export function clearCache(key: string): Promise<void> {
  return AsyncStorage.removeItem(key);
}
