import AsyncStorage from '@react-native-async-storage/async-storage';
import { Account } from '../features/accounts/domain/account';
import { getUserAccounts } from '../features/accounts/account-service';

const cacheKey = 'secure-wallet/accounts';

export async function getAccounts(ownerUid: string): Promise<Account[]> {
  const cached = await AsyncStorage.getItem(cacheKey);
  if (cached) {
    return (JSON.parse(cached) as Account[]).filter(
      (account) => account.ownerUid === ownerUid,
    );
  }

  const accounts = await getUserAccounts(ownerUid);
  await AsyncStorage.setItem(cacheKey, JSON.stringify(accounts));
  return accounts;
}

export async function saveAccount(
  details: Omit<Account, 'id'>,
  id?: string,
): Promise<Account> {
  const cached = await AsyncStorage.getItem(cacheKey);
  const accounts = cached ? (JSON.parse(cached) as Account[]) : [];
  const account: Account = { ...details, id: id ?? String(Date.now()) };
  const existingIndex = id ? accounts.findIndex((item) => item.id === id) : -1;
  const nextAccounts =
    existingIndex >= 0
      ? accounts.map((item, index) =>
          index === existingIndex ? account : item,
        )
      : [account, ...accounts];

  await AsyncStorage.setItem(cacheKey, JSON.stringify(nextAccounts));
  return account;
}

export async function deleteAccount(id: string): Promise<void> {
  const cached = await AsyncStorage.getItem(cacheKey);
  const accounts = cached ? (JSON.parse(cached) as Account[]) : [];
  const nextAccounts = accounts.filter((account) => account.id !== id);

  await AsyncStorage.setItem(cacheKey, JSON.stringify(nextAccounts));
}
