import { forwardRef, type ComponentRef } from 'react';
import type { StyleProp, TextInput, TextInputProps, ViewStyle } from 'react-native';

import { IconButton } from './Button';
import { Input } from './Input';
import type { IconName } from './Icon';

export interface SearchInputProps extends Omit<TextInputProps, 'style'> {
  value: string;
  onChangeText: (text: string) => void;
  icon?: IconName;
  containerStyle?: StyleProp<ViewStyle>;
}

export const SearchInput = forwardRef<ComponentRef<typeof TextInput>, SearchInputProps>(function SearchInput(
  { value, onChangeText, icon = 'search-outline', placeholder = 'Search', containerStyle, ...rest },
  ref,
) {
  return (
    <Input
      ref={ref}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      leftIcon={icon}
      autoCorrect={false}
      autoCapitalize="none"
      returnKeyType="search"
      containerStyle={containerStyle}
      right={value ? <IconButton icon="close-circle" size={28} accessibilityLabel="Clear search" onPress={() => onChangeText('')} /> : null}
      {...rest}
    />
  );
});
