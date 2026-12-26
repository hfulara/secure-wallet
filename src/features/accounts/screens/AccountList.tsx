import React, { useEffect, useRef, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Header } from '../../../core/components/Header';
import { styles } from '../../../core/components/styles';
import {
  deleteAccount as deleteCachedAccount,
  getAccounts,
  saveAccount,
} from '../../../services/accounts';
import { Account } from '../domain/account';
import {
  DEFAULT_ACCOUNT_CATEGORIES,
  normalizeAccountCategory,
} from '../domain/account';
import {
  createAccountCategory,
  deleteAccount as deleteAccountFromFirestore,
  getUserAccountCategories,
  getUserAccounts as getAccountsFromFirestore,
} from '../account-service';
import { AddAccount } from './AddAccount';
import { CategoryHome } from './CategoryHome';
import {
  ACCOUNT_CREATION_LIMIT,
  unlimitedAccountOwnerUids,
} from '../../../config';

const homeCategoriesStorageKey = (ownerUid: string) =>
  `secure-wallet/home-categories/${ownerUid}`;

export function AccountList({
  onMenu,
  ownerUid,
}: {
  onMenu: () => void;
  ownerUid: string;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<string[]>(
    DEFAULT_ACCOUNT_CATEGORIES,
  );
  const [visibleCategories, setVisibleCategories] = useState<string[]>(
    DEFAULT_ACCOUNT_CATEGORIES,
  );
  const [hasSavedHomeCategoryPreference, setHasSavedHomeCategoryPreference] =
    useState(false);
  const [homeCategoryPreferenceLoaded, setHomeCategoryPreferenceLoaded] =
    useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string) => {
    if (toastTimeout.current) clearTimeout(toastTimeout.current);
    setToastMessage(message);
    toastTimeout.current = setTimeout(() => {
      setToastMessage('');
      toastTimeout.current = null;
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (toastTimeout.current) clearTimeout(toastTimeout.current);
    };
  }, []);

  const loadAccounts = async () => {
    setHomeCategoryPreferenceLoaded(false);
    try {
      const savedHomeCategories = await AsyncStorage.getItem(
        homeCategoriesStorageKey(ownerUid),
      );
      setHasSavedHomeCategoryPreference(savedHomeCategories !== null);
      setHomeCategoryPreferenceLoaded(true);

      const remoteAccounts = await getAccountsFromFirestore(ownerUid);
      const savedCategories = await getUserAccountCategories(ownerUid);

      for (const account of remoteAccounts) {
        await saveAccount(account, account.id);
      }
      setAccounts(await getAccounts(ownerUid));
      const availableCategories = [
        ...DEFAULT_ACCOUNT_CATEGORIES,
        ...savedCategories.map(normalizeAccountCategory),
        ...remoteAccounts.map((account) =>
          normalizeAccountCategory(account.category),
        ),
      ];
      const uniqueCategories = availableCategories.filter(
        (category, index) =>
          availableCategories.findIndex(
            (candidate) =>
              candidate.toLowerCase() === category.toLowerCase(),
          ) === index,
      );
      setCategories(uniqueCategories);
      const savedSelection: unknown = savedHomeCategories
        ? JSON.parse(savedHomeCategories)
        : null;
      const selectedCategoryNames = Array.isArray(savedSelection)
        ? savedSelection.filter(
            (selected): selected is string => typeof selected === 'string',
          )
        : null;
      setVisibleCategories(
        selectedCategoryNames
          ? uniqueCategories.filter(
              (category) =>
                selectedCategoryNames.some(
                  (selected) =>
                    selected.toLowerCase() === category.toLowerCase(),
                ),
            )
          : uniqueCategories,
      );
    } catch (error) {
      Alert.alert(
        'Unable to load accounts',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAccounts();
  }, [ownerUid]);

  const openDetails = (account: Account, isReadOnly: boolean) => {
    setSelectedAccount(account);
    setReadOnly(isReadOnly);
    setFormVisible(true);
  };

  const handleSave = async (
    details: Omit<Account, 'id'>,
    id: string | undefined,
    isUpdate: boolean,
  ) => {
    setSaving(true);
    try {
      const saved = await saveAccount({ ...details, ownerUid }, id);
      setAccounts((current) => {
        const existingIndex = current.findIndex((item) => item.id === saved.id);

        return existingIndex >= 0
          ? current.map((item, index) =>
              index === existingIndex ? saved : item,
            )
          : [saved, ...current];
      });
      showToast(
        isUpdate ? 'Account has been updated' : 'Account has been created',
      );
    } catch {
      Alert.alert('Unable to save account', 'Please try again.');
      throw new Error('Account save failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = (account: Account) => {
    Alert.alert(
      'Delete account?',
      `This will permanently delete ${account.name}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void handleDelete(account.id),
        },
      ],
    );
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await deleteAccountFromFirestore(id);
      await deleteCachedAccount(id);
      setAccounts((current) => current.filter((item) => item.id !== id));
      setFormVisible(false);
      setSelectedAccount(null);
      showToast('Account has been deleted');
    } catch {
      Alert.alert('Unable to delete account', 'Please try again.');
      throw new Error('Account delete failed');
    } finally {
      setSaving(false);
    }
  };

  const normalizedSearch = searchText.trim().toLowerCase();
  const categoryAccounts = selectedCategory
    ? accounts.filter(
        (account) =>
          normalizeAccountCategory(account.category) === selectedCategory,
      )
    : accounts;
  const filteredAccounts = normalizedSearch
    ? categoryAccounts.filter((account) =>
        account.name.toLowerCase().includes(normalizedSearch),
      )
    : categoryAccounts;
  const hasUnlimitedAccountCreation =
    unlimitedAccountOwnerUids.includes(ownerUid);
  const canCreateAccount =
    hasUnlimitedAccountCreation || accounts.length < ACCOUNT_CREATION_LIMIT;
  const accountLimitMessage =
    'We are working hard to release subscription based account creation. Meanwhile, enjoy five accounts to be saved.';

  const openCreate = () => {
    if (!canCreateAccount) {
      showToast(accountLimitMessage);
      return;
    }
    setSelectedAccount(null);
    setReadOnly(false);
    setFormVisible(true);
  };

  const handleCreateCategory = async (name: string): Promise<boolean> => {
    const newName = normalizeAccountCategory(name.trim());
    if (
      categories.some(
        (category) => category.toLowerCase() === newName.toLowerCase(),
      )
    ) {
      Alert.alert(
        'Unable to create category',
        'A category with this name already exists.',
      );
      return false;
    }

    try {
      await createAccountCategory(ownerUid, newName);
      const nextVisibleCategories = visibleCategories.includes(newName)
        ? visibleCategories
        : [...visibleCategories, newName];
      setCategories((current) =>
        current.some(
          (category) => category.toLowerCase() === newName.toLowerCase(),
        )
          ? current
          : [...current, newName],
      );
      setVisibleCategories(nextVisibleCategories);
      setHasSavedHomeCategoryPreference(true);
      try {
        await AsyncStorage.setItem(
          homeCategoriesStorageKey(ownerUid),
          JSON.stringify(nextVisibleCategories),
        );
      } catch {
        Alert.alert(
          'Category created',
          'The category was created, but its home screen preference could not be saved.',
        );
      }
      showToast('Category has been created');
      return true;
    } catch (error) {
      Alert.alert(
        'Unable to create category',
        error instanceof Error ? error.message : 'Please try again.',
      );
      return false;
    }
  };

  const saveVisibleCategories = async (selection: string[]) => {
    await AsyncStorage.setItem(
      homeCategoriesStorageKey(ownerUid),
      JSON.stringify(selection),
    );
    setVisibleCategories(selection);
    setHasSavedHomeCategoryPreference(true);
  };

  return (
    <View style={styles.flex}>
      <Header
        title={selectedCategory ?? 'Categories'}
        onMenu={onMenu}
        rightAction={
          selectedCategory
            ? () => {
                setSelectedCategory(null);
                setSearchText('');
              }
            : undefined
        }
        rightActionLabel='Back to categories'
        rightActionIcon='arrow-left'
      />
      {loading && !accounts.length ? (
        <View style={styles.center}>
          <ActivityIndicator color='#38707f' />
          <Text style={styles.muted}>Loading...</Text>
        </View>
      ) : !selectedCategory ? (
        <CategoryHome
          categories={categories}
          visibleCategories={visibleCategories}
          initialSelectionRequired={
            homeCategoryPreferenceLoaded &&
            !hasSavedHomeCategoryPreference
          }
          accounts={accounts}
          onSelect={setSelectedCategory}
          onCreate={handleCreateCategory}
          onSaveVisibleCategories={saveVisibleCategories}
        />
      ) : (
        <FlatList
          data={filteredAccounts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            !filteredAccounts.length && styles.listEmptyContent,
          ]}
          refreshing={loading}
          onRefresh={() => void loadAccounts()}
          ListHeaderComponent={
            <View>
              <View style={styles.accountSearchRow}>
                <TextInput
                  value={searchText}
                  onChangeText={setSearchText}
                  placeholder='Search accounts by name'
                  placeholderTextColor='#71858a'
                  style={styles.accountSearch}
                  accessibilityLabel='Search accounts by name'
                  autoCapitalize='none'
                  returnKeyType='search'
                />
                {searchText ? (
                  <Pressable
                    accessibilityRole='button'
                    accessibilityLabel='Clear search'
                    style={styles.accountSearchClear}
                    onPress={() => setSearchText('')}
                  >
                    <Feather name='x-circle' size={20} color='#71858a' />
                  </Pressable>
                ) : null}
              </View>
              {toastMessage ? (
                <View accessibilityLiveRegion='polite' style={styles.toast}>
                  <Text style={styles.toastText}>{toastMessage}</Text>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyResults}>
              <Text style={styles.empty}>
                {normalizedSearch
                  ? 'No matching accounts'
                  : `No accounts in ${selectedCategory}`}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole='button'
              accessibilityLabel={`Open ${item.name}`}
              style={styles.account}
              onPress={() => openDetails(item, true)}
            >
              <View style={styles.taskCopy}>
                <Text style={styles.taskNote}>{item.name}</Text>
                <Text style={styles.taskDate}>{item.userId}</Text>
                <Text style={styles.taskDate}>
                  {normalizeAccountCategory(item.category)}
                </Text>
              </View>
              <View style={styles.accountActions}>
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel={`Edit ${item.name}`}
                  style={styles.accountAction}
                  onPress={(event) => {
                    event.stopPropagation();
                    openDetails(item, false);
                  }}
                >
                  <Feather name='edit' size={25} color='#38707f' />
                </Pressable>
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel={`Delete ${item.name}`}
                  style={styles.accountAction}
                  onPress={(event) => {
                    event.stopPropagation();
                    deleteAccount(item);
                  }}
                >
                  <Feather name='trash-2' size={25} color='#b42318' />
                </Pressable>
              </View>
            </Pressable>
          )}
        />
      )}
      {selectedCategory && (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Add account'
          style={styles.fab}
          onPress={openCreate}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      )}
      <AddAccount
        visible={formVisible}
        account={selectedAccount}
        ownerUid={ownerUid}
        categories={categories}
        defaultCategory={selectedCategory ?? undefined}
        readOnly={readOnly}
        saving={saving}
        canCreateAccount={canCreateAccount}
        onClose={() => setFormVisible(false)}
        onSave={handleSave}
      />
    </View>
  );
}
