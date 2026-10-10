import React, { useState } from 'react';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Button } from '../../../core/components/Button';
import { styles } from '../../../core/components/styles';
import { authIsConfigured } from '../../../services/auth';
import { isValidEmail, isValidPassword } from '../../../core/utils/validation';
import { errorMessage } from '../../../core/errors/app-error';
import { register, resetPassword, signIn } from '../auth-service';
import { IconButton } from '../../../core/components/IconButton';
import Ionicons from '@expo/vector-icons/Ionicons';

const logo = require('../../../../assets/logo.png');
const savedAuthEmailKey = 'securewallet_last_auth_email';

export function AuthScreen({
  mode,
  onModeChange,
  onBiometricSuccess,
  onPasswordSuccess,
  biometricSessionAvailable,
}: {
  mode: 'login' | 'register';
  onModeChange: (mode: 'login' | 'register') => void;
  onBiometricSuccess: (email: string) => void;
  onPasswordSuccess: () => void;
  biometricSessionAvailable: boolean;
}) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [supportsBiometrics, setSupportsBiometrics] = useState(false);
  const [usePasswordLogin, setUsePasswordLogin] = useState(false);
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const scrollViewRef = React.useRef<ScrollView | null>(null);
  const focusedField = React.useRef(false);

  React.useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      if (focusedField.current) {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      focusedField.current = false;
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const scrollFocusedFieldIntoView = () => {
    focusedField.current = true;
    requestAnimationFrame(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    });
  };

  const clearFocusedField = () => {
    focusedField.current = false;
  };

  const usernameError = username.trim() ? '' : 'Username is required.';
  const emailError = !email.trim()
    ? 'Email is required.'
    : isValidEmail(email)
      ? ''
      : 'Enter a valid email address.';
  const passwordError = !password
    ? 'Password is required.'
    : !isValidPassword(password)
      ? 'Password must be at least 8 characters.'
      : '';

  React.useEffect(() => {
    let isMounted = true;

    const checkBiometrics = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        const savedEmail = await SecureStore.getItemAsync(savedAuthEmailKey);

        if (isMounted) {
          setSupportsBiometrics(
            hasHardware &&
              isEnrolled &&
              biometricSessionAvailable &&
              !!savedEmail,
          );
        }
      } catch {
        if (isMounted) {
          setSupportsBiometrics(false);
        }
      }
    };

    void checkBiometrics();

    return () => {
      isMounted = false;
    };
  }, [biometricSessionAvailable]);

  React.useEffect(() => {
    setUsePasswordLogin(false);
    setUsernameTouched(false);
    setEmailTouched(false);
    setPasswordTouched(false);
    setFormSubmitted(false);
  }, [mode]);

  const changeMode = (nextMode: 'login' | 'register') => {
    setUsernameTouched(false);
    setEmailTouched(false);
    setPasswordTouched(false);
    setFormSubmitted(false);
    onModeChange(nextMode);
  };

  const persistAuthEmail = async (loginEmail: string) => {
    await SecureStore.setItemAsync(savedAuthEmailKey, loginEmail);
  };

  const submit = async () => {
    setFormSubmitted(true);
    setUsernameTouched(true);
    setEmailTouched(true);
    setPasswordTouched(true);

    if (
      emailError ||
      passwordError ||
      (mode === 'register' && usernameError)
    ) {
      return;
    }

    if (!authIsConfigured)
      return Alert.alert(
        'Firebase is not configured',
        'Copy .env.example to .env and add the Firebase web configuration.',
      );

    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
        await persistAuthEmail(email.trim());
      } else {
        await register(username.trim(), email.trim(), password);
        await persistAuthEmail(email.trim());
      }
      onPasswordSuccess();
    } catch (error) {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String(error.code)
          : '';
      const incorrectCredentials =
        mode === 'login' &&
        [
          'auth/invalid-credential',
          'auth/invalid-login-credentials',
          'auth/user-not-found',
          'auth/wrong-password',
        ].includes(errorCode);

      Alert.alert(
        incorrectCredentials
          ? 'Incorrect login details'
          : mode === 'login'
            ? 'Login Failure'
            : 'Registration Failure',
        incorrectCredentials
          ? 'The email or password is incorrect. Please check your details and try again.'
          : errorMessage(error, 'Please try again.'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleBiometricLogin = async () => {
    if (!authIsConfigured) {
      return Alert.alert(
        'Firebase is not configured',
        'Copy .env.example to .env and add the Firebase web configuration.',
      );
    }

    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) {
      return Alert.alert(
        'Biometric unavailable',
        'Enable Face ID or fingerprint in your device settings first.',
      );
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Authenticate to unlock Secure Wallet',
      fallbackLabel: 'Use passcode',
      disableDeviceFallback: false,
    });

    if (!result.success) {
      return Alert.alert(
        'Biometric authentication failed',
        'Please try again or use your email and password.',
      );
    }

    const savedEmail =
      email.trim() || (await SecureStore.getItemAsync(savedAuthEmailKey));

    if (!savedEmail || !isValidEmail(savedEmail)) {
      return Alert.alert(
        'Enter your email',
        'Enter the account email before using biometric access.',
      );
    }

    try {
      setBusy(true);
      onBiometricSuccess(savedEmail);
    } catch (error) {
      Alert.alert(
        'Biometric login failed',
        errorMessage(
          error,
          'Please log in again with your email and password.',
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!isValidEmail(email)) {
      return Alert.alert('Enter email', 'Please enter a valid email first.');
    }

    try {
      setBusy(true);
      await resetPassword(email.trim());
      Alert.alert(
        'Password reset sent',
        `Check ${email.trim()} for reset instructions.`,
      );
    } catch (error) {
      Alert.alert('Reset failed', errorMessage(error, 'Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{ padding: 24, paddingTop: 60 }}
        keyboardShouldPersistTaps='handled'
      >
        <Image
          source={logo}
          style={{ width: 120, height: 110, alignSelf: 'center' }}
          resizeMode='contain'
        />
        <Text
          style={{
            color: '#38707f',
            fontSize: 34,
            fontWeight: '800',
            textAlign: 'center',
          }}
        >
          Secure Wallet
        </Text>
        <Text
          style={{
            color: '#71858a',
            textAlign: 'center',
            marginTop: 8,
            marginBottom: 32,
            fontSize: 16,
            fontWeight: '500',
          }}
        >
          {mode === 'login'
            ? 'The memory your passwords deserve.'
            : 'Create your account space.'}
        </Text>
        {mode === 'register' && (
          <View style={{ marginBottom: 16 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: 7,
              }}
            >
              <Text
                style={{ color: '#29474f', fontSize: 15, fontWeight: '700' }}
              >
                Username <Text style={{ color: '#c2413b' }}>*</Text>
              </Text>
              <Text style={{ color: '#71858a', fontSize: 12 }}>Required</Text>
            </View>
            <TextInput
              value={username}
              onChangeText={setUsername}
              onFocus={scrollFocusedFieldIntoView}
              onBlur={() => {
                clearFocusedField();
                setUsernameTouched(true);
              }}
              autoCapitalize='words'
              autoComplete='username'
              placeholder='Your name'
              placeholderTextColor='#71858a'
              accessibilityLabel='Username, required'
              style={[
                styles.input,
                { marginBottom: 0 },
                (usernameTouched || formSubmitted) && usernameError
                  ? styles.inputError
                  : undefined,
              ]}
            />
            {(usernameTouched || formSubmitted) && !!usernameError && (
              <Text
                accessibilityLiveRegion='polite'
                style={{
                  color: '#b42318',
                  fontSize: 13,
                  marginTop: 6,
                  marginLeft: 2,
                }}
              >
                {usernameError}
              </Text>
            )}
          </View>
        )}
        <View style={{ marginBottom: 16 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 7,
            }}
          >
            <Text style={{ color: '#29474f', fontSize: 15, fontWeight: '700' }}>
              Email <Text style={{ color: '#c2413b' }}>*</Text>
            </Text>
            <Text style={{ color: '#71858a', fontSize: 12 }}>Required</Text>
          </View>
          <TextInput
            value={email}
            onChangeText={setEmail}
            onFocus={scrollFocusedFieldIntoView}
            onBlur={() => {
              clearFocusedField();
              setEmailTouched(true);
            }}
            autoCapitalize='none'
            autoComplete='email'
            keyboardType='email-address'
            placeholder='you@example.com'
            placeholderTextColor='#71858a'
            accessibilityLabel='Email, required'
            style={[
              styles.input,
              { marginBottom: 0 },
              (emailTouched || formSubmitted) && emailError
                ? styles.inputError
                : undefined,
            ]}
          />
          {(emailTouched || formSubmitted) && !!emailError && (
            <Text
              accessibilityLiveRegion='polite'
              style={{
                color: '#b42318',
                fontSize: 13,
                marginTop: 6,
                marginLeft: 2,
              }}
            >
              {emailError}
            </Text>
          )}
        </View>
        <View style={{ marginBottom: 16 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 7,
            }}
          >
            <Text style={{ color: '#29474f', fontSize: 15, fontWeight: '700' }}>
              Password <Text style={{ color: '#c2413b' }}>*</Text>
            </Text>
            <Text style={{ color: '#71858a', fontSize: 12 }}>Required</Text>
          </View>
          <TextInput
            value={password}
            onChangeText={setPassword}
            onFocus={scrollFocusedFieldIntoView}
            onBlur={() => {
              clearFocusedField();
              setPasswordTouched(true);
            }}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            secureTextEntry
            placeholder='At least 8 characters'
            placeholderTextColor='#71858a'
            accessibilityLabel='Password, required'
            style={[
              styles.input,
              { marginBottom: 0 },
              (passwordTouched || formSubmitted) && passwordError
                ? styles.inputError
                : undefined,
            ]}
          />
          {(passwordTouched || formSubmitted) && !!passwordError && (
            <Text
              accessibilityLiveRegion='polite'
              style={{
                color: '#b42318',
                fontSize: 13,
                marginTop: 6,
                marginLeft: 2,
              }}
            >
              {passwordError}
            </Text>
          )}
        </View>
        {mode === 'login' && (
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            {supportsBiometrics && (
              <Pressable
                onPress={() => setUsePasswordLogin((value) => !value)}
                disabled={busy}
              >
                <Text
                  style={{
                    color: '#38707f',
                    fontSize: 15,
                    fontWeight: '600',
                    textDecorationLine: 'underline',
                  }}
                >
                  {usePasswordLogin ? 'Use Fingerprint' : 'Use Password'}
                </Text>
              </Pressable>
            )}
            <View style={{ alignItems: 'flex-end', marginBottom: 12 }}>
              <Pressable
                onPress={() => void handleForgotPassword()}
                disabled={busy}
              >
                <Text
                  style={{
                    color: '#38707f',
                    fontSize: 15,
                    fontWeight: '600',
                    textDecorationLine: 'underline',
                  }}
                >
                  Forgot password?
                </Text>
              </Pressable>
            </View>
          </View>
        )}
        {mode === 'login' && (
          <>
            {supportsBiometrics && !usePasswordLogin ? (
              <IconButton
                iconSource={
                  <Ionicons name='finger-print' size={28} color='#fff' />
                }
                label={busy ? 'Checking...' : 'Use Fingerprint'}
                onPress={() => void handleBiometricLogin()}
                disabled={busy}
                style={{ alignSelf: 'stretch', marginTop: 20 }}
              />
            ) : (
              <Button
                title={busy ? 'Working...' : 'Log in'}
                onPress={submit}
                disabled={busy}
              />
            )}
          </>
        )}
        {mode === 'register' && (
          <Button
            title={busy ? 'Working...' : 'Register'}
            onPress={submit}
            disabled={busy}
          />
        )}
        <Button
          title={mode === 'login' ? 'Create an account' : 'Back to login'}
          onPress={() => changeMode(mode === 'login' ? 'register' : 'login')}
          secondary
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
