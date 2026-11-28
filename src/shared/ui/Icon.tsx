import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type IconColor = ComponentProps<typeof MaterialCommunityIcons>['color'];

interface IconProps {
  name: IconName;
  size?: number;
  color: IconColor;
}

/** Outline icons from one set only, so every screen looks consistent. Decorative by default. */
export function Icon({ name, size = 20, color }: IconProps) {
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
