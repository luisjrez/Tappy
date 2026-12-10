import type { Meta, StoryObj } from '@storybook/react-native';
import { Text } from 'react-native';

import { ListGroup, ListRow } from './list-group';

const ignorePress = () => undefined;

const meta = {
  title: 'Componentes/Lista agrupada',
  component: ListGroup,
  args: { title: 'Soporte', children: null },
  parameters: {
    ticket: 'M16',
    design: 'Pen F6JGRG · 04·01 Ayuda (bUwl0)',
    testID: 'story-list-row',
  },
} satisfies Meta<typeof ListGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Acciones: Story = {
  render: (args) => (
    <ListGroup title={args.title}>
      <ListRow
        testID="story-list-row"
        icon={'circle-question-mark'}
        label="Ayuda"
        onPress={ignorePress}
      />
      <ListRow
        testID="story-list-row-danger"
        icon={'log-out'}
        label="Cerrar sesión"
        tone="danger"
        onPress={ignorePress}
      />
    </ListGroup>
  ),
  parameters: { state: 'actions' },
};

export const Desplegado: Story = {
  render: (args) => (
    <ListGroup title={args.title}>
      <ListRow
        testID="story-list-row"
        icon={'clock-3'}
        label="Un pago sigue pendiente"
        expanded
        onPress={ignorePress}
      >
        <Text>«Pendiente» significa que el banco aún no confirma el pago.</Text>
      </ListRow>
    </ListGroup>
  ),
  parameters: { state: 'expanded' },
};

export const Pendiente: Story = {
  render: (args) => (
    <ListGroup title={args.title}>
      <ListRow
        testID="story-list-row"
        icon={'file-text'}
        label="Términos y privacidad"
        detail="Los términos y el aviso de privacidad aún no están publicados."
      />
    </ListGroup>
  ),
  parameters: { state: 'not-published' },
};
