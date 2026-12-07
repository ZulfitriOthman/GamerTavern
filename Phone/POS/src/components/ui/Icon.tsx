import Ionicons from '@expo/vector-icons/Ionicons';
import type { StyleProp, TextStyle } from 'react-native';

import { Colors } from '@/constants/theme';

export type IconName = keyof typeof Ionicons.glyphMap;

export function isIconName(name: string): name is IconName {
  return name in Ionicons.glyphMap;
}

export interface IconProps {
  /** Ionicons name. Unknown names fall back to a neutral glyph. */
  name: IconName | string;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}

export function Icon({ name, size = 20, color = Colors.text, style }: IconProps) {
  return <Ionicons name={isIconName(name) ? name : 'ellipse-outline'} size={size} color={color} style={style} />;
}
