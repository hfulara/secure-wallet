import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Animated,
  Alert,
  KeyboardAvoidingView,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Button } from '../../../core/components/Button';
import { styles } from '../../../core/components/styles';
import { colors } from '../../../config';
import EncryptionHelper from '../../../core/utils/encryption-helper';

export function VaultPassphraseScreen({
  ownerUid,
  prepareEncryption,
  onUnlock,
}: {
  ownerUid: string;
  prepareEncryption: (onProgress: (message: string) => void) => Promise<void>;
  onUnlock: () => void;
}) {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');

  const [showPassphrase, setShowPassphrase] = useState(false);
  const [showConfirmPassphrase, setShowConfirmPassphrase] = useState(false);

  const [busy, setBusy] = useState(false);
  const [preparationMessage, setPreparationMessage] = useState(
    'Saving your passphrase securely...',
  );
  const [progressTrackWidth, setProgressTrackWidth] = useState(0);
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView | null>(null);
  const confirmFieldFocused = useRef(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      if (confirmFieldFocused.current) {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      confirmFieldFocused.current = false;
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!busy || progressTrackWidth === 0) return;

    const animation = Animated.loop(
      Animated.timing(progressAnimation, {
        toValue: 1,
        duration: 1100,
        useNativeDriver: true,
      }),
    );
    animation.start();

    return () => {
      animation.stop();
      progressAnimation.setValue(0);
    };
  }, [busy, progressAnimation, progressTrackWidth]);

  const strength = useMemo(() => {
    if (!passphrase) {
      return {
        label: '',
        score: 0,
      };
    }

    let score = 0;

    if (passphrase.length >= 12) score++;
    if (passphrase.length >= 16) score++;
    if (/[A-Z]/.test(passphrase)) score++;
    if (/[0-9]/.test(passphrase)) score++;
    if (/[^A-Za-z0-9]/.test(passphrase)) score++;

    if (score <= 2) {
      return {
        label: 'Weak',
        score: 2,
      };
    }

    if (score <= 3) {
      return {
        label: 'Good',
        score: 3,
      };
    }

    return {
      label: 'Strong',
      score: 5,
    };
  }, [passphrase]);

  const isValid =
    passphrase.length >= 12 &&
    confirmPassphrase.length >= 12 &&
    passphrase === confirmPassphrase;

  const unlock = async () => {
    if (passphrase.length < 12) {
      Alert.alert(
        'Passphrase too short',
        'Your vault passphrase must contain at least 12 characters.',
      );
      return;
    }

    if (passphrase !== confirmPassphrase) {
      Alert.alert(
        'Passphrases do not match',
        'Please make sure both passphrases are exactly the same.',
      );
      return;
    }

    setBusy(true);
    setPreparationMessage('Saving your passphrase securely...');

    try {
      await EncryptionHelper.setPassphrase(ownerUid, passphrase);
      await prepareEncryption(setPreparationMessage);

      setPassphrase('');
      setConfirmPassphrase('');

      onUnlock();
    } catch (error) {
      Alert.alert(
        'Unable to prepare your vault',
        error instanceof Error && error.message
          ? error.message
          : 'Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingVertical: 18,
            justifyContent: 'center',
          }}
          keyboardShouldPersistTaps='handled'
        >
          {/* Logo */}
          <View
            style={{
              alignItems: 'center',
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                color: '#38707F',
                fontSize: 32,
                fontWeight: '700',
              }}
            >
              Secure Wallet
            </Text>

            <Text
              style={{
                color: colors.muted,
                fontSize: 15,
                marginTop: 5,
              }}
            >
              Your vault. Your key. Your privacy.
            </Text>
          </View>

          {/* Zero Knowledge Card */}
          <View
            style={{
              backgroundColor: '#EEF7F8',
              borderRadius: 16,
              padding: 16,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: '#CFE3E6',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <Feather
                name='shield'
                size={21}
                color='#38707F'
                style={{ marginRight: 8 }}
              />

              <Text
                style={{
                  color: '#38707F',
                  fontSize: 16,
                  fontWeight: '800',
                }}
              >
                Zero-Knowledge Encryption
              </Text>
            </View>

            <Text
              style={{
                color: colors.ink,
                fontSize: 14,
                lineHeight: 21,
              }}
            >
              Your vault is encrypted on the device. Your passphrase is never
              shared with the server.
            </Text>
          </View>

          {/* Heading */}
          <Text
            style={{
              color: colors.ink,
              fontSize: 23,
              fontWeight: '800',
              marginBottom: 8,
            }}
          >
            Create your vault
          </Text>

          <Text
            style={[
              styles.muted,
              {
                marginBottom: 22,
                lineHeight: 21,
              },
            ]}
          >
            Create a strong passphrase to protect your accounts.
          </Text>

          {/* Passphrase */}
          <Text style={styles.fieldLabel}>Vault Passphrase</Text>

          <View
            style={{
              position: 'relative',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <TextInput
              value={passphrase}
              onChangeText={setPassphrase}
              editable={!busy}
              placeholder='Enter your passphrase'
              placeholderTextColor={colors.muted}
              style={[
                styles.input,
                {
                  paddingRight: 55,
                },
              ]}
              secureTextEntry={!showPassphrase}
              autoCapitalize='none'
              autoCorrect={false}
              autoComplete='off'
              textContentType='none'
              accessibilityLabel='Vault passphrase'
            />

            <TouchableOpacity
              onPress={() => setShowPassphrase((value) => !value)}
              disabled={busy}
              style={{
                position: 'absolute',
                right: 8,
                top: 8,
                padding: 8,
              }}
            >
              <Feather
                name={showPassphrase ? 'eye' : 'eye-off'}
                size={18}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Strength */}
          {passphrase.length > 0 && (
            <View style={{ marginBottom: 18 }}>
              <View
                style={{
                  flexDirection: 'row',
                  gap: 4,
                  marginBottom: 6,
                }}
              >
                {[1, 2, 3, 4, 5].map((item) => (
                  <View
                    key={item}
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: 4,
                      backgroundColor:
                        item <= strength.score ? '#38707F' : '#D9E0E2',
                    }}
                  />
                ))}
              </View>

              <Text
                style={{
                  color: '#38707F',
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {strength.label} passphrase
              </Text>
            </View>
          )}

          {/* Confirm */}
          <Text style={styles.fieldLabel}>Confirm Passphrase</Text>

          <View
            style={{
              position: 'relative',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <TextInput
              value={confirmPassphrase}
              onChangeText={setConfirmPassphrase}
              editable={!busy}
              placeholder='Enter passphrase again'
              placeholderTextColor={colors.muted}
              style={[
                styles.input,
                {
                  paddingRight: 55,
                },
              ]}
              secureTextEntry={!showConfirmPassphrase}
              autoCapitalize='none'
              autoCorrect={false}
              autoComplete='off'
              textContentType='none'
              accessibilityLabel='Confirm vault passphrase'
              onFocus={() => {
                confirmFieldFocused.current = true;
                requestAnimationFrame(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                });
              }}
              onBlur={() => {
                confirmFieldFocused.current = false;
              }}
            />

            <TouchableOpacity
              onPress={() => setShowConfirmPassphrase((value) => !value)}
              disabled={busy}
              style={{
                position: 'absolute',
                right: 8,
                top: 8,
                padding: 8,
              }}
            >
              <Feather
                name={showConfirmPassphrase ? 'eye' : 'eye-off'}
                size={18}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Requirements */}
          <View style={{ marginBottom: 18 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 5,
              }}
            >
              <Feather
                name={passphrase.length >= 12 ? 'check-circle' : 'circle'}
                size={15}
                color={passphrase.length >= 12 ? '#38707F' : colors.muted}
                style={{ marginRight: 7 }}
              />
              <Text
                style={{
                  color: passphrase.length >= 12 ? '#38707F' : colors.muted,
                  fontSize: 13,
                }}
              >
                At least 12 characters
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Feather
                name={isValid ? 'check-circle' : 'circle'}
                size={15}
                color={isValid ? '#38707F' : colors.muted}
                style={{ marginRight: 7 }}
              />
              <Text
                style={{
                  color: isValid ? '#38707F' : colors.muted,
                  fontSize: 13,
                }}
              >
                Passphrases match
              </Text>
            </View>
          </View>

          {/* Important warning */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#FFF8EC',
              borderRadius: 12,
              padding: 13,
              marginBottom: 22,
              borderWidth: 1,
              borderColor: '#F5E0C3',
            }}
          >
            <Feather
              name='alert-triangle'
              size={17}
              color='#6B4B16'
              style={{ marginRight: 8 }}
            />

            <Text
              style={{
                flex: 1,
                color: '#6B4B16',
                fontSize: 12,
                lineHeight: 18,
              }}
            >
              Important: Your passphrase cannot be recovered. Keep it safe and
              use the same passphrase on every device.
              {Platform.OS === 'web'
                ? ' This browser keeps it in memory only; enter it again after reloading.'
                : ''}
            </Text>
          </View>

          {/* Button */}
          <Button
            title={busy ? 'Securing Vault...' : 'Create Secure Vault'}
            onPress={() => void unlock()}
            disabled={busy || !isValid}
          />

          {/* Footer */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 16,
            }}
          >
            <Feather
              name='lock'
              size={13}
              color={colors.muted}
              style={{ marginRight: 5 }}
            />
            <Text
              style={{
                textAlign: 'center',
                color: colors.muted,
                fontSize: 12,
              }}
            >
              Privacy by design
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        visible={busy}
        transparent
        animationType='fade'
        statusBarTranslucent
        onRequestClose={() => undefined}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: 24,
            backgroundColor: 'rgba(12, 28, 32, 0.48)',
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: '100%',
              maxWidth: 360,
              alignItems: 'center',
              padding: 24,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <ActivityIndicator size='large' color={colors.primary} />
            <Text
              style={{
                marginTop: 16,
                color: colors.ink,
                fontSize: 18,
                fontWeight: '700',
              }}
            >
              Creating your secure vault
            </Text>
            <Text
              style={{
                marginTop: 6,
                marginBottom: 18,
                color: colors.muted,
                textAlign: 'center',
              }}
            >
              {preparationMessage}
            </Text>
            <View
              onLayout={({ nativeEvent }) =>
                setProgressTrackWidth(nativeEvent.layout.width)
              }
              style={{
                width: '100%',
                height: 7,
                overflow: 'hidden',
                borderRadius: 4,
                backgroundColor: colors.border,
              }}
            >
              {progressTrackWidth > 0 && (
                <Animated.View
                  style={{
                    width: Math.min(progressTrackWidth * 0.35, 110),
                    height: '100%',
                    borderRadius: 4,
                    backgroundColor: colors.primary,
                    transform: [
                      {
                        translateX: progressAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [
                            -Math.min(progressTrackWidth * 0.35, 110),
                            progressTrackWidth,
                          ],
                        }),
                      },
                    ],
                  }}
                />
              )}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
