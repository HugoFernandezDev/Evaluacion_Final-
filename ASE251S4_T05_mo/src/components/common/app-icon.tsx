import React from 'react';
import type { ColorValue } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants';
import type { IconDefinition, IoniconName, MaterialIconName } from '../../types';

export type AppIconProps =
  | {
      name: IoniconName;
      family?: 'ionicons';
      size?: number;
      color?: ColorValue;
    }
  | {
      name: MaterialIconName;
      family: 'material';
      size?: number;
      color?: ColorValue;
    };

export function AppIcon({ name, family = 'ionicons', size = 22, color = COLORS.primaryDark }: AppIconProps) {
  if (family === 'material') {
    return <MaterialCommunityIcons name={name as MaterialIconName} size={size} color={color} />;
  }
  return <Ionicons name={name as IoniconName} size={size} color={color} />;
}

export function renderIconDefinition(icon: IconDefinition, size: number, color: ColorValue): React.ReactNode {
  if (icon.family === 'material') {
    return <AppIcon name={icon.name} family="material" size={size} color={color} />;
  }
  return <AppIcon name={icon.name} family="ionicons" size={size} color={color} />;
}
