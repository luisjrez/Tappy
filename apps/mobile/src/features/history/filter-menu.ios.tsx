import { Host, Label, Menu, Picker, RNHostView } from '@expo/ui/swift-ui';
import { accessibilityLabel, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';

import { FilterPill } from './filter-pill';
import { filterLabel, filters } from './filters';

type FilterMenuProps = { filterKey: string; onSelect: (key: string) => void };

export const FilterMenu = ({ filterKey, onSelect }: FilterMenuProps) => (
  <Host testID="history-filter-row" matchContents>
    <Menu
      label={
        <RNHostView matchContents>
          <FilterPill label={filterLabel(filterKey)} />
        </RNHostView>
      }
      modifiers={[accessibilityLabel(`Filtrar cobros: ${filterLabel(filterKey)}`)]}
    >
      <Picker
        testID="history-filter"
        selection={filterKey}
        onSelectionChange={onSelect}
        modifiers={[pickerStyle('inline')]}
      >
        {filters.map((option) => (
          <Label
            key={option.key}
            title={option.label}
            systemImage={option.symbol}
            modifiers={[tag(option.key)]}
          />
        ))}
      </Picker>
    </Menu>
  </Host>
);
