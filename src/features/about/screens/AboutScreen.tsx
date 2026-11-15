import React from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Header } from '../../../core/components/Header';
import { styles } from '../../../core/components/styles';
import { contributors } from '../../../services/about';

const ABOUT_COPY = {
  screenTitle: 'About',
  appName: 'Secure Wallet',
  introduction:
    'A private place for your digital life. Secure Wallet helps you organize account details and protect sensitive information with encryption controlled by your vault passphrase.',
  privacyTitle: 'Zero-Knowledge Privacy',
  privacyDescription: 'Secure Wallet follows a zero-knowledge security model. Your data is encrypted on your device before storage, and neither your vault passphrase nor the encryption keys are ever transmitted, stored, or accessible to the server.',
  passphraseTitle: 'Passphrase-Based Protection',
  passphraseDescription: 'Your vault is secured by a passphrase that only you know. This passphrase is separate from your account sign-in credentials and is required to unlock and decrypt your vault data. Choose a strong passphrase and keep it safe, as it cannot be recovered.',
  authenticatedEncryptionTitle: 'PBKDF2 & AES Encryption',
  authenticatedEncryptionDescription: 'Secure Wallet derives a cryptographic encryption key from your vault passphrase using PBKDF2 with a unique salt. Your data is then protected using industry-standard AES encryption, helping keep your information confidential and secure even if stored data is exposed.',

  passphraseReminder:
    'Keep your vault passphrase somewhere safe. You will need it to unlock your encrypted vault.',
  visitUs: 'Visit us',
  linkedIn: 'LinkedIn',
  contributorAccessibilityLabel: 'contributor',
  linkedInUrl: 'https://www.linkedin.com/in/himanshu-fulara-31466371/',
  recommendedApp: 'Recommended app',
  playStoreAccessibilityLabel: 'Open Pooja Samhita on Google Play',
  poojaSamhita: 'Pooja Samhita',
  poojaSamhitaAuthor: 'By Himanshu Fulara',
  poojaSamhitaDescription:
    'Discover Mantras, Geeta, Puja rituals, Panchang & monthly Hindu calendar.',
  poojaSamhitaIcon: 'ॐ',
  poojaSamhitaPlayStoreUrl:
    'https://play.google.com/store/search?q=pooja%20samhita&c=apps&hl=en_IN',
  contributorSection: 'Contributor & Owner',
} as const;

export function AboutScreen({ onMenu }: { onMenu: () => void }) {
  return (
    <View style={styles.flex}>
      <Header title={ABOUT_COPY.screenTitle} onMenu={onMenu} />
      <ScrollView contentContainerStyle={{ padding: 22 }}>
        <Text style={{ color: '#18343b', fontSize: 28, fontWeight: '800' }}>
          {ABOUT_COPY.appName}
        </Text>
        <Text style={{ color: '#71858a', fontSize: 14, marginTop: 8 }}>
          {ABOUT_COPY.introduction}
        </Text>
        <View
          style={{
            backgroundColor: '#eef7f8',
            borderColor: '#cfe3e6',
            borderWidth: 1,
            borderRadius: 14,
            padding: 16,
            marginTop: 22,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <Feather name='shield' size={21} color='#38707f' />
            <Text style={{ color: '#18343b', fontSize: 17, fontWeight: '700' }}>
              {ABOUT_COPY.privacyTitle}
            </Text>
          </View>
          <Text
            style={{
              color: '#496269',
              fontSize: 14,
              lineHeight: 21,
              marginTop: 9,
            }}
          >
            {ABOUT_COPY.privacyDescription}
          </Text>
        </View>
        <View
          style={{
            backgroundColor: '#fff',
            borderColor: '#d8e3e5',
            borderWidth: 1,
            borderRadius: 14,
            padding: 16,
            marginTop: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <Feather name='key' size={20} color='#38707f' />
            <Text style={{ color: '#18343b', fontSize: 16, fontWeight: '700' }}>
              {ABOUT_COPY.passphraseTitle}
            </Text>
          </View>
          <Text
            style={{
              color: '#496269',
              fontSize: 14,
              lineHeight: 21,
              marginTop: 9,
            }}
          >
            {ABOUT_COPY.passphraseDescription}
          </Text>
        </View>
        <View
          style={{
            backgroundColor: '#fff',
            borderColor: '#d8e3e5',
            borderWidth: 1,
            borderRadius: 14,
            padding: 16,
            marginTop: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <Feather name='lock' size={20} color='#38707f' />
            <Text style={{ color: '#18343b', fontSize: 16, fontWeight: '700' }}>
              {ABOUT_COPY.authenticatedEncryptionTitle}
            </Text>
          </View>
          <Text
            style={{
              color: '#496269',
              fontSize: 14,
              lineHeight: 21,
              marginTop: 9,
            }}
          >
            {ABOUT_COPY.authenticatedEncryptionDescription}
          </Text>
        </View>
        <Text
          style={{
            color: '#71858a',
            fontSize: 13,
            lineHeight: 19,
            marginTop: 12,
          }}
        >
          {ABOUT_COPY.passphraseReminder}
        </Text>
        <Text
          style={{
            color: '#18343b',
            fontSize: 19,
            fontWeight: '700',
            marginTop: 30,
            marginBottom: 10,
          }}
        >
          {ABOUT_COPY.visitUs}
        </Text>
        <Pressable onPress={() => Linking.openURL(ABOUT_COPY.linkedInUrl)}>
          <Text style={{ color: '#38707f', fontSize: 16, paddingVertical: 7 }}>
            {ABOUT_COPY.linkedIn}
          </Text>
        </Pressable>
        <Text
          style={{
            color: '#18343b',
            fontSize: 19,
            fontWeight: '700',
            marginTop: 30,
            marginBottom: 10,
          }}
        >
          {ABOUT_COPY.recommendedApp}
        </Text>
        <Pressable
          accessibilityRole='link'
          accessibilityLabel={ABOUT_COPY.playStoreAccessibilityLabel}
          style={styles.recommendedApp}
          onPress={() => Linking.openURL(ABOUT_COPY.poojaSamhitaPlayStoreUrl)}
        >
          <View style={styles.recommendedAppIcon}>
            <Text style={styles.recommendedAppIconText}>
              {ABOUT_COPY.poojaSamhitaIcon}
            </Text>
          </View>
          <View style={styles.recommendedAppCopy}>
            <Text style={styles.recommendedAppTitle}>
              {ABOUT_COPY.poojaSamhita}
            </Text>
            <Text style={styles.recommendedAppAuthor}>
              {ABOUT_COPY.poojaSamhitaAuthor}
            </Text>
            <Text style={styles.recommendedAppDescription}>
              {ABOUT_COPY.poojaSamhitaDescription}
            </Text>
          </View>
          <Feather name='external-link' size={20} color='#38707f' />
        </Pressable>
        <Text
          style={{
            color: '#18343b',
            fontSize: 19,
            fontWeight: '700',
            marginTop: 30,
            marginBottom: 10,
          }}
        >
          {ABOUT_COPY.contributorSection}
        </Text>

        {contributors.map(([id, title, designation]) => (
          <View
            key={id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderTopWidth: 1,
              borderTopColor: '#d8e3e5',
              paddingVertical: 14,
              gap: 14,
            }}
          >
            <Image
              source={require('../../../../assets/dev.webp')}
              accessibilityLabel={`${title}, ${ABOUT_COPY.contributorAccessibilityLabel}`}
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: '#d8e3e5',
              }}
            />
            <View>
              <Text
                style={{ color: '#18343b', fontSize: 16, fontWeight: '600' }}
              >
                {title}
              </Text>
              <Text style={styles.muted}>{designation}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
