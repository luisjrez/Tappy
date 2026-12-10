import { Host, Picker } from '@expo/ui';
import { StyleSheet, View } from 'react-native';

import { brandSurface } from '@/theme/tokens';

import { filters } from './filters';

type FilterMenuProps = { filterKey: string; onSelect: (key: string) => void };

export const FilterMenu = ({ filterKey, onSelect }: FilterMenuProps) => (
  <View testID="history-filter-row" style={[styles.row, { backgroundColor: brandSurface.fill }]}>
    <Host matchContents colorScheme="dark" seedColor={brandSurface.text}>
      <Picker
        testID="history-filter"
        accessibilityLabel="Filtrar cobros"
        selectedValue={filterKey}
        onValueChange={onSelect}
      >
        {filters.map((option) => (
          <Picker.Item key={option.key} label={option.label} value={option.key} />
        ))}
      </Picker>
    </Host>
  </View>
);

const styles = StyleSheet.create({
  row: { minHeight: 44, borderRadius: 22, justifyContent: 'center' },
});
