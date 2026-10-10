import React, { useEffect, useRef, useState } from 'react';
import { Feather } from '@expo/vector-icons';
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
  deleteAccount as deleteAccountFromFirestore,
  getUserAccounts as getAccountsFromFirestore,
} from '../account-service';
import { AddAccount } from './AddAccount';
import {
  ACCOUNT_CREATION_LIMIT,
  unlimitedAccountOwnerUids,
} from '../../../config';

export function AccountList({
  onMenu,
  ownerUid,
}: {
  onMenu: () => void;
  ownerUid: string;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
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
    try {
      const remoteAccounts = await getAccountsFromFirestore(ownerUid);

      for (const account of remoteAccounts) {
        await saveAccount(account, account.id);
      }
      setAccounts(await getAccounts(ownerUid));
    } catch {
      Alert.alert('Unable to load accounts', 'Please try again.');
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
  const filteredAccounts = normalizedSearch
    ? accounts.filter((account) =>
        account.name.toLowerCase().includes(normalizedSearch),
      )
    : accounts;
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

  return (
    <View style={styles.flex}>
      <Header title='Accounts' onMenu={onMenu} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color='#38707f' />
          <Text style={styles.muted}>Loading...</Text>
        </View>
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
                  : 'No accounts saved'}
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
                <Text style={styles.taskDate}>{item.category}</Text>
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
      <Pressable
        accessibilityLabel='Add account'
        style={styles.fab}
        onPress={openCreate}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
      <AddAccount
        visible={formVisible}
        account={selectedAccount}
        ownerUid={ownerUid}
        readOnly={readOnly}
        saving={saving}
        canCreateAccount={canCreateAccount}
        onClose={() => setFormVisible(false)}
        onSave={handleSave}
      />
    </View>
  );
}
