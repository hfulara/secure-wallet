import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { styles } from './styles';
export function Header({
  title,
  onMenu,
  rightAction,
  rightActionLabel,
  rightActionIcon = 'refresh-cw',
}: {
  title: string;
  onMenu: () => void;
  rightAction?: () => void;
  rightActionLabel?: string;
  rightActionIcon?: React.ComponentProps<typeof Feather>['name'];
}) {
  return (
    <View style={styles.header}>
      <Pressable onPress={onMenu} accessibilityLabel='Open menu'>
        <Text style={styles.menuText}>☰</Text>
      </Pressable>
      <Text style={styles.headerTitle}>{title}</Text>
      {rightAction ? (
        <Pressable
          onPress={rightAction}
          accessibilityRole='button'
          accessibilityLabel={rightActionLabel ?? 'Header action'}
          style={styles.headerAction}
        >
          <Feather name={rightActionIcon} size={23} color='#fff' />
        </Pressable>
      ) : (
        <View style={styles.headerAction} />
      )}
    </View>
  );
}
