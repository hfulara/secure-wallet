import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { colors } from '../../config';
export type Screen = 'accounts' | 'tasks' | 'about';
export function Drawer({
  username,
  email,
  screen,
  onClose,
  onNavigate,
  onLogout,
}: {
  username: string;
  email: string;
  screen: Screen;
  onClose: () => void;
  onNavigate: (screen: Screen) => void;
  onLogout: () => void;
}) {
  const item = (
    name: Screen | 'logout',
    label: string,
    icon: React.ComponentProps<typeof MaterialIcons>['name'],
  ) => (
    <Pressable
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: 18,
        gap: 15,
        backgroundColor: screen === name ? '#e6f0f1' : '#fff',
      }}
      onPress={() => (name === 'logout' ? onLogout() : onNavigate(name))}
    >
      <MaterialIcons name={icon} size={24} color={colors.primary} />

      <Text style={{ color: colors.ink, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
  return (
    <Modal animationType='slide' transparent visible onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }}
        onPress={onClose}
      >
        <Pressable
          style={{ width: '80%', height: '100%', backgroundColor: '#fff' }}
          onPress={(event) => event.stopPropagation()}
        >
          <View
            style={{
              backgroundColor: colors.primary,
              padding: 24,
              paddingTop: 55,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 29,
                  backgroundColor: '#d8e3e5',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: 25,
                    fontWeight: '700',
                  }}
                >
                  {(username || email).slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <Text
                style={{
                  color: '#fff',
                  fontSize: 17,
                  fontWeight: '700',
                  marginLeft: 14,
                }}
              >
                {username || 'User'}
              </Text>
            </View>
            <Text style={{ color: '#fff', marginTop: 14, fontSize: 15 }}>
              {email}
            </Text>
          </View>
          {item('accounts', 'Accounts', 'account-balance-wallet')}
          {item('tasks', 'Todo Tasks', 'check-circle-outline')}
          {item('about', 'About', 'info-outline')}
          {item('logout', 'Logout', 'logout')}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
