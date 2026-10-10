import { initializeApp } from 'firebase/app';
import {
  addDoc,
  collection,
  doc,
  deleteDoc,
  getDoc,
  getFirestore,
  getDocs,
  query,
  where,
  updateDoc,
} from 'firebase/firestore';

import { firebaseConfig } from '../../config';
import { Account, AccountCategory } from './domain/account';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const ACCOUNTS_COLLECTION = 'Accounts';

export type SaveAccountInput = {
  ownerUid: string;
  category: AccountCategory;
  name: string;
  userId: string;
  password: string;
};

export type UpdateAccountInput = {
  id: string;
  category?: AccountCategory;
  name?: string;
  userId?: string;
  password?: string;
};

const toFirestoreAccount = (account: SaveAccountInput) => ({
  OwnerUID: account.ownerUid,
  Category: account.category,
  Name: account.name,
  UserID: account.userId,
  Password: account.password,
});

/**
 * Saves a new account to Firestore.
 *
 * Password should already be encrypted before calling this method.
 */
export const saveAccount = async (
  account: SaveAccountInput,
): Promise<string> => {
  const accountData = toFirestoreAccount(account);

  try {
    const docRef = await addDoc(
      collection(db, ACCOUNTS_COLLECTION),
      accountData,
    );

    console.log(`Account successfully added: ${docRef.id}`);

    return docRef.id;
  } catch (error) {
    console.error('Error adding account to Firestore:', error);

    throw error;
  }
};

export const getUserAccounts = async (ownerUid: string): Promise<Account[]> => {
  const snapshot = await getDocs(
    query(
      collection(db, ACCOUNTS_COLLECTION),
      where('OwnerUID', '==', ownerUid),
    ),
  );

  return snapshot.docs.map((accountDocument) => {
    const data = accountDocument.data();

    return {
      id: accountDocument.id,
      ownerUid: data.OwnerUID as string,
      category: data.Category as AccountCategory,
      name: data.Name as string,
      userId: data.UserID as string,
      password: data.Password as string,
    };
  });
};

/**
 * Updates only fields whose values have actually changed.
 *
 * Returns true when Firestore was updated,
 * false when there was nothing to update.
 */
export const updateAccount = async (
  account: UpdateAccountInput,
): Promise<boolean> => {
  const { id, category, name, userId, password } = account;

  const accountRef = doc(db, ACCOUNTS_COLLECTION, id);

  try {
    const existingSnapshot = await getDoc(accountRef);

    if (!existingSnapshot.exists()) {
      throw new Error(`Account with id "${id}" does not exist.`);
    }

    const existingData = existingSnapshot.data();

    const updates: Record<string, unknown> = {};

    if (category !== undefined && category !== existingData.Category) {
      updates.Category = category;
    }

    if (name !== undefined && name !== existingData.Name) {
      updates.Name = name;
    }

    if (userId !== undefined && userId !== existingData.UserID) {
      updates.UserID = userId;
    }

    if (password !== undefined && password !== existingData.Password) {
      updates.Password = password;
    }

    if (Object.keys(updates).length === 0) {
      console.log(`No changes detected for account ${id}.`);

      return false;
    }

    await updateDoc(accountRef, updates);

    console.log(`Account ${id} successfully updated.`);

    return true;
  } catch (error) {
    console.error(`Error updating account ${id}:`, error);

    throw error;
  }
};

export const deleteAccount = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, ACCOUNTS_COLLECTION, id));
    console.log(`Account ${id} successfully deleted.`);
  } catch (error) {
    console.error(`Error deleting account ${id}:`, error);
    throw error;
  }
};
