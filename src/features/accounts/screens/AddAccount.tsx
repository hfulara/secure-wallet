import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Platform,
  Share,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import DropDownPicker from 'react-native-dropdown-picker';
import { Button } from '../../../core/components/Button';
import { Header } from '../../../core/components/Header';
import { styles } from '../../../core/components/styles';
import { colors } from '../../../config';
import { Account, AccountCategory } from '../domain/account';
import { SafeAreaView } from 'react-native-safe-area-context';
import EncryptionHelper from '../../../core/utils/encryption-helper';
import {
  saveAccount as saveAccountToFirestore,
  updateAccount as updateAccountInFirestore,
} from '../account-service';

const accountCategories: { label: string; value: AccountCategory }[] = [
  { label: 'Choose Category', value: 'Choose Category' },
  { label: 'Banking', value: 'Banking' },
  { label: 'Email', value: 'Email' },
  { label: 'Goverment', value: 'Goverment' },
  { label: 'Investment', value: 'Investment' },
  { label: 'Payment', value: 'Payment' },
  { label: 'Social', value: 'Social' },
  { label: 'Shopping', value: 'Shopping' },
  { label: 'Telecom', value: 'Telecom' },
  { label: 'Personal', value: 'Personal' },
  { label: 'Work', value: 'Work' },
  { label: 'Other', value: 'Other' },
];

export function AddAccount({
  visible,
  account,
  ownerUid,
  readOnly = false,
  saving,
  canCreateAccount,
  onClose,
  onSave,
}: {
  visible: boolean;
  account: Account | null;
  ownerUid: string;
  readOnly?: boolean;
  saving: boolean;
  canCreateAccount: boolean;
  onClose: () => void;
  onSave: (
    details: Omit<Account, 'id'>,
    id: string | undefined,
    isUpdate: boolean,
  ) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [passwordEdited, setPasswordEdited] = useState(false);
  const [visiblePassword, setVisiblePassword] = useState('');
  const [category, setCategory] = useState<AccountCategory>('Choose Category');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [decryptingPassword, setDecryptingPassword] = useState(false);
  const [decryptProgressWidth, setDecryptProgressWidth] = useState(0);
  const [encryptingPassword, setEncryptingPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const decryptProgress = useRef(new Animated.Value(0)).current;
  const originalDecryptedPassword = useRef<string | null>(null);
  const scrollViewRef = useRef<ScrollView | null>(null);
  const passwordFieldFocused = useRef(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      if (passwordFieldFocused.current) {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      passwordFieldFocused.current = false;
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const scrollPasswordFieldIntoView = () => {
    passwordFieldFocused.current = true;
    requestAnimationFrame(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    });
  };

  useEffect(() => {
    if (!visible) return;
    setName(account?.name ?? '');
    setUserId(account?.userId ?? '');
    setPassword(account?.password ?? '');
    setPasswordEdited(false);
    setVisiblePassword('');
    originalDecryptedPassword.current = null;
    setCategory(account?.category ?? 'Choose Category');
    setPasswordVisible(false);
    setCategoryOpen(false);
    setHasAttemptedSubmit(false);
  }, [account, visible]);

  useEffect(() => {
    if (!decryptingPassword || decryptProgressWidth === 0) return;

    const animation = Animated.loop(
      Animated.timing(decryptProgress, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
    );
    animation.start();

    return () => {
      animation.stop();
      decryptProgress.setValue(0);
    };
  }, [decryptingPassword, decryptProgress, decryptProgressWidth]);

  const enteredPassword = passwordVisible ? visiblePassword : password;
  const passwordChanged =
    !!account?.id &&
    passwordEdited &&
    originalDecryptedPassword.current !== null &&
    enteredPassword !== originalDecryptedPassword.current;
  const hasAccountChanges =
    !account?.id ||
    name.trim() !== account.name ||
    userId.trim() !== account.userId ||
    category !== account.category ||
    passwordChanged;

  const isNameInvalid = hasAttemptedSubmit && !name.trim();
  const isUserIdInvalid = hasAttemptedSubmit && !userId.trim();
  const isPasswordInvalid = hasAttemptedSubmit && !password;
  const isCategoryInvalid =
    hasAttemptedSubmit && category === 'Choose Category';

  const togglePasswordVisibility = async () => {
    if (decryptingPassword) return;

    if (passwordVisible) {
      setPassword(visiblePassword);
      setPasswordVisible(false);
      return;
    }

    if (passwordEdited) {
      setVisiblePassword(password);
      setPasswordVisible(true);
      return;
    }

    if (!account?.password) {
      originalDecryptedPassword.current = '';
      setVisiblePassword(password);
      setPasswordVisible(true);
      return;
    }

    setDecryptingPassword(true);
    try {
      const decryptedPassword = await EncryptionHelper.decryptText(
        account.password,
        ownerUid,
      );
      originalDecryptedPassword.current = decryptedPassword;
      setVisiblePassword(decryptedPassword);
      setPasswordVisible(true);
    } catch (error) {
      Alert.alert(
        'Unable to decrypt password',
        error instanceof Error && error.message
          ? error.message
          : 'The saved password could not be decrypted. Check the vault passphrase and try again.',
      );
    } finally {
      setDecryptingPassword(false);
    }
  };

  const shareVaultPassphrase = async () => {
    try {
      const vaultPassphrase = await EncryptionHelper.getPassphrase(ownerUid);
      await Share.share({
        title: 'Secure Wallet vault passphrase',
        message: `Secure Wallet vault passphrase: ${vaultPassphrase}`,
      });
    } catch {
      Alert.alert(
        'Unable to share passphrase',
        'You can reveal the passphrase and share it using a trusted channel.',
      );
    }
  };

  const submit = async () => {
    setHasAttemptedSubmit(true);

    if (
      !name.trim() ||
      !userId.trim() ||
      !password ||
      category === 'Choose Category'
    ) {
      return;
    }

    if (!account && !canCreateAccount) {
      Alert.alert(
        'Account limit reached',
        'We are working hard to release subscription based account creation. Meanwhile, enjoy five accounts to be saved.',
      );
      return;
    }

    setSubmitting(true);
    try {
      let encryptedPassword = account?.password ?? '';
      if (!account?.id || passwordChanged) {
        setEncryptingPassword(true);
        try {
          encryptedPassword = await EncryptionHelper.encryptText(
            enteredPassword,
            ownerUid,
          );
        } finally {
          setEncryptingPassword(false);
        }
      }

      const payload = {
        ownerUid,
        name: name.trim(),
        userId: userId.trim(),
        password: encryptedPassword,
        category,
      };

      let persistedId = account?.id;
      if (account?.id) {
        const updated = await updateAccountInFirestore({
          id: account.id,
          ...payload,
        });
        if (!updated) {
          onClose();
          return;
        }
      } else {
        persistedId = await saveAccountToFirestore(payload);
      }

      await onSave(payload, persistedId, Boolean(account?.id));
      onClose();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'An unexpected error occurred. Please try again.';
      Alert.alert('Unable to save account', message);
    } finally {
      setSubmitting(false);
    }
  };

  const editing = Boolean(account);
  return (
    <Modal visible={visible} animationType='slide' onRequestClose={onClose}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Header
            title={editing ? 'Account Details' : 'Create Account'}
            onMenu={onClose}
          />
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={{ padding: 18 }}
            keyboardShouldPersistTaps='handled'
          >
          <Text style={styles.fieldLabel}>Account Category</Text>
          <DropDownPicker
            open={categoryOpen}
            disabled={readOnly}
            value={category}
            items={accountCategories}
            setOpen={setCategoryOpen}
            setValue={(callback) => {
              const nextValue =
                typeof callback === 'function' ? callback(category) : callback;
              setCategory(nextValue as AccountCategory);
            }}
            placeholder='Select category'
            listMode='SCROLLVIEW'
            zIndex={3000}
            zIndexInverse={1000}
            style={[styles.dropdown, isCategoryInvalid && styles.dropdownError]}
            textStyle={styles.dropdownText}
            dropDownContainerStyle={styles.dropdownMenu}
            selectedItemContainerStyle={styles.dropdownOptionSelected}
            selectedItemLabelStyle={styles.dropdownOptionTextSelected}
            itemSeparator={true}
            itemSeparatorStyle={{ backgroundColor: colors.border }}
            ArrowDownIconComponent={() => (
              <Text style={styles.dropdownChevron}>▾</Text>
            )}
            ArrowUpIconComponent={() => (
              <Text style={styles.dropdownChevron}>▴</Text>
            )}
          />
          <Text style={styles.fieldLabel}>Account Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            editable={!readOnly}
            placeholder='User account name'
            placeholderTextColor={colors.muted}
            style={[styles.input, isNameInvalid && styles.inputError]}
            autoCapitalize='words'
          />
          <Text style={styles.fieldLabel}>Account User ID</Text>
          <TextInput
            value={userId}
            onChangeText={setUserId}
            editable={!readOnly}
            placeholder='Username or email'
            placeholderTextColor={colors.muted}
            style={[styles.input, isUserIdInvalid && styles.inputError]}
            autoCapitalize='none'
          />
          <Text style={styles.fieldLabel}>Vault Passphrase</Text>
          <Text style={styles.muted}>
            Saved in SecureStore on this device. Use the same phrase on other
            devices; anyone who receives it can decrypt your saved secrets.
          </Text>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Share vault passphrase'
            onPress={() => void shareVaultPassphrase()}
            style={{
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginTop: 10,
              marginBottom: 18,
            }}
          >
            <Feather name='share-2' size={18} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700' }}>
              Share passphrase
            </Text>
          </Pressable>
          <Text style={styles.fieldLabel}>Account User Password</Text>
          <View
            onLayout={({ nativeEvent }) =>
              setDecryptProgressWidth(nativeEvent.layout.width)
            }
            style={[
              styles.passwordRow,
              decryptingPassword && { marginBottom: 0 },
              { position: 'relative', overflow: 'hidden' },
              isPasswordInvalid && styles.passwordRowError,
            ]}
          >
            <TextInput
              value={passwordVisible ? visiblePassword : password}
              onChangeText={(value) => {
                setPassword(value);
                setVisiblePassword(value);
                setPasswordEdited(true);
              }}
              onFocus={scrollPasswordFieldIntoView}
              onBlur={() => {
                passwordFieldFocused.current = false;
              }}
              editable={!readOnly && (!account?.id || passwordVisible)}
              placeholder='Password'
              placeholderTextColor={colors.muted}
              style={styles.passwordInput}
              secureTextEntry={!passwordVisible}
              autoCapitalize='none'
            />
            <Pressable
              accessibilityRole='button'
              accessibilityLabel={
                passwordVisible ? 'Hide password' : 'Show password'
              }
              disabled={decryptingPassword}
              onPress={() => void togglePasswordVisibility()}
              style={styles.passwordToggle}
            >
              <Feather
                name={passwordVisible ? 'eye' : 'eye-off'}
                size={22}
                color={decryptingPassword ? colors.muted : colors.primary}
              />
            </Pressable>
            {decryptingPassword && (
              <View
                pointerEvents='none'
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: 0,
                  left: 0,
                  height: 3,
                  backgroundColor: colors.border,
                }}
              >
                {decryptProgressWidth > 0 && (
                  <Animated.View
                    style={{
                      width: Math.min(decryptProgressWidth * 0.3, 72),
                      height: '100%',
                      borderRadius: 2,
                      backgroundColor: colors.primary,
                      transform: [
                        {
                          translateX: decryptProgress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [
                              -Math.min(decryptProgressWidth * 0.3, 72),
                              decryptProgressWidth,
                            ],
                          }),
                        },
                      ],
                    }}
                  />
                )}
              </View>
            )}
          </View>
          {account?.id && !passwordVisible && !readOnly && (
            <Text style={[styles.muted, { marginTop: -10, marginBottom: 16 }]}>
              Decrypt the saved password with the eye button before editing it.
            </Text>
          )}
          {!readOnly && (
            <Button
              title={
                encryptingPassword
                  ? 'Encrypting...'
                  : submitting || saving
                    ? 'Saving...'
                    : editing
                      ? 'Save Changes'
                      : 'Create Account'
              }
              onPress={() => void submit()}
              disabled={
                saving ||
                submitting ||
                encryptingPassword ||
                (editing && !hasAccountChanges)
              }
            />
          )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
