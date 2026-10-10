import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  StyleProp,
  Text,
  ViewStyle,
} from 'react-native';
import { styles } from './styles';

export function IconButton({
  icon,
  iconSource,
  imageSource,
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  style,
}: {
  icon?: string;
  iconSource?: React.ReactNode;
  imageSource?: ImageSourcePropType;
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  style?: StyleProp<ViewStyle>;
}) {
  const isSecondary = variant === 'secondary';
  const isGhost = variant === 'ghost';
  return (
    <Pressable
      accessibilityRole='button'
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.iconButton,
        isSecondary && styles.iconButtonSecondary,
        isGhost && styles.iconButtonGhost,
        !isSecondary && !isGhost && styles.iconButtonPrimary,
        disabled && styles.disabled,
        style,
      ]}
    >
      {iconSource ? (
        iconSource
      ) : imageSource ? (
        <Image
          source={imageSource}
          style={[
            styles.iconButtonImage,
            { width: 75, height: 75, marginTop: 15 },
          ]}
        />
      ) : (
        <Text
          style={[
            styles.iconButtonIcon,
            isSecondary && styles.iconButtonSecondaryText,
          ]}
        >
          {icon ?? '•'}
        </Text>
      )}
      {label ? (
        <Text
          style={[
            styles.iconButtonLabel,
            isSecondary && styles.iconButtonSecondaryText,
          ]}
        >
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}
