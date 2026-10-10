import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { User } from 'firebase/auth';
import * as SecureStore from 'expo-secure-store';
import { colors } from '../config';
import { styles } from '../core/components/styles';
import { subscribeToAuth } from '../features/auth/auth-service';
import { AuthScreen } from '../features/auth/screens/AuthScreen';
import { AboutScreen } from '../features/about/screens/AboutScreen';
import { Drawer, Screen } from '../features/navigation/Drawer';
import { TodoTasksScreen } from '../features/todos/screens/TodoTasksScreen';
import { AccountList } from '../features/accounts/screens/AccountList';
import { getUserAccounts } from '../features/accounts/account-service';
import { TodoRepositoryImpl } from '../features/todos/data/todo-repository-impl';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import EncryptionHelper from '../core/utils/encryption-helper';
import { VaultPassphraseScreen } from '../features/auth/screens/VaultPassphraseScreen';

const repository = new TodoRepositoryImpl();
const savedAuthEmailKey = 'securewallet_last_auth_email';

void SplashScreen.preventAutoHideAsync();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [biometricEmail, setBiometricEmail] = useState<string | null>(null);
  const [biometricLocked, setBiometricLocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [vaultState, setVaultState] = useState<{
    ownerUid: string;
    status: 'checking' | 'setup' | 'ready';
  } | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [screen, setScreen] = useState<Screen>('accounts');
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    const unsubscribe = subscribeToAuth((next) => {
      setUser(next);
      if (!next) {
        setVaultState(null);
        setBiometricLocked(false);
        setReady(true);
        return;
      }

      void SecureStore.getItemAsync(savedAuthEmailKey).then((savedEmail) => {
        setBiometricLocked(Boolean(savedEmail));
        setReady(true);
      });
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setVaultState(null);
      return;
    }

    let active = true;
    setVaultState({ ownerUid: user.uid, status: 'checking' });
    void EncryptionHelper.hasPassphrase(user.uid)
      .then((hasPassphrase) => {
        if (active) {
          setVaultState({
            ownerUid: user.uid,
            status: hasPassphrase ? 'ready' : 'setup',
          });
        }
      })
      .catch(() => {
        if (active) setVaultState({ ownerUid: user.uid, status: 'setup' });
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!ready) return;

    const timeout = setTimeout(() => {
      void SplashScreen.hideAsync();
    }, 2500);

    return () => clearTimeout(timeout);
  }, [ready]);

  if (!ready)
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  if ((!user && !biometricEmail) || biometricLocked)
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar barStyle='dark-content' />
        <AuthScreen
          mode={mode}
          onModeChange={setMode}
          onBiometricSuccess={(email) => {
            setBiometricEmail(email);
            setBiometricLocked(false);
          }}
          onPasswordSuccess={() => {
            setBiometricEmail(null);
            setBiometricLocked(false);
          }}
          biometricSessionAvailable={Boolean(user)}
        />
      </SafeAreaView>
    );
  if (
    user &&
    (vaultState?.ownerUid !== user.uid || vaultState.status === 'checking')
  )
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  if (
    user &&
    vaultState?.ownerUid === user.uid &&
    vaultState.status === 'setup'
  )
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar barStyle='dark-content' />
        <VaultPassphraseScreen
          ownerUid={user.uid}
          prepareEncryption={async (onProgress) => {
            onProgress('Loading existing account records...');
            const accounts = await getUserAccounts(user.uid);
            await EncryptionHelper.prepareDecryption(
              user.uid,
              accounts.map((account) => account.password),
              onProgress,
            );
            await EncryptionHelper.prepareEncryption(user.uid, onProgress);
          }}
          onUnlock={() =>
            setVaultState({ ownerUid: user.uid, status: 'ready' })
          }
        />
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle='dark-content' />
      {screen === 'tasks' ? (
        <TodoTasksScreen
          repository={repository}
          ownerUid={user?.uid ?? ''}
          onMenu={() => setDrawer(true)}
        />
      ) : screen === 'accounts' ? (
        <AccountList
          ownerUid={user?.uid ?? ''}
          onMenu={() => setDrawer(true)}
        />
      ) : (
        <AboutScreen onMenu={() => setDrawer(true)} />
      )}
      {drawer && (
        <Drawer
          username={user?.displayName ?? ''}
          email={user?.email ?? biometricEmail ?? ''}
          screen={screen}
          onClose={() => setDrawer(false)}
          onNavigate={(next) => {
            setScreen(next);
            setDrawer(false);
          }}
          onLogout={() => {
            setDrawer(false);
            if (user) {
              setBiometricEmail(user.email);
              setBiometricLocked(true);
            } else {
              setBiometricEmail(null);
            }
          }}
        />
      )}
    </SafeAreaView>
  );
}
