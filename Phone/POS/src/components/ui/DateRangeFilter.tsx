import type { StyleProp, ViewStyle } from 'react-native';

import { DATE_RANGE_PRESETS, type DateRangePreset } from '@/utils/date';

import { Select } from './Select';

export function DateRangeFilter({
  value,
  onChange,
  style,
}: {
  value: DateRangePreset;
  onChange: (v: DateRangePreset) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Select
      compact
      icon="calendar-outline"
      value={value}
      onChange={onChange}
      options={DATE_RANGE_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
      style={style}
    />
  );
}
