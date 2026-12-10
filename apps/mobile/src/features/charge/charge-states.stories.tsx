import type { Meta, StoryObj } from '@storybook/react-native';
import { StyleSheet, View } from 'react-native';

import type { SaleSummary } from '@/api/sales';
import { catalogAttempt, catalogSale, LONGEST_AMOUNT_CENTS } from '@/catalog/fixtures';
import { space } from '@/theme/tokens';

import {
  NotCurrent,
  OfflineOutcome,
  Preparing,
  QuotaNotice,
  ReceivedDetails,
  ReceivedHero,
  UnderReview,
  Unknown,
  Verifying,
  WaitingHero,
  WaitingPayment,
} from './charge-states';
import { OutcomeHero } from './charge-outcome';

const styles = StyleSheet.create({
  outcome: { paddingTop: space[24], paddingHorizontal: space[24], paddingBottom: 34 },
  body: { paddingTop: space[24], paddingHorizontal: space[20], paddingBottom: 34 },
});

const stayHere = () => undefined;

const Waiting = ({ sale, payload, now }: { sale: SaleSummary; payload: string; now: Date }) => (
  <View>
    <WaitingHero sale={sale} onBack={stayHere} />
    <View style={styles.body}>
      <WaitingPayment sale={sale} payload={payload} now={now} />
    </View>
  </View>
);

const Received = ({ sale }: { sale: SaleSummary }) => (
  <View>
    <ReceivedHero sale={sale} onBack={stayHere} />
    <View style={styles.body}>
      <ReceivedDetails sale={sale} today="2026-12-08" />
    </View>
  </View>
);

const paidTransfer = {
  amountCents: 30010,
  occurredAt: '2026-12-08T16:46:00Z',
  datedBy: 'payment',
  receivedAt: '2026-12-08T16:46:04Z',
  providerTransactionId: 'CD2026120810461',
};

const meta = {
  title: 'Cobro/Estados',
  component: Waiting,
  args: {
    sale: catalogSale(),
    payload: 'catalog-qr-payload',
    now: new Date('2026-12-08T18:01:00Z'),
  },
  parameters: { ticket: 'M09', design: 'Pen F6JGRG · 01·04 Esperando pago (d74BU)' },
} satisfies Meta<typeof Waiting>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EsperandoPago: Story = {
  parameters: { state: 'waiting', testID: 'charge-qr-amount' },
};

export const EsperandoMontoMaximo: Story = {
  args: { sale: catalogSale({ amountCents: LONGEST_AMOUNT_CENTS }) },
  parameters: { state: 'longest-amount', testID: 'charge-qr-amount' },
};

export const EsperandoConVencimiento: Story = {
  args: {
    sale: catalogSale({ latestAttempt: catalogAttempt({ expiresAt: '2026-12-08T18:16:00Z' }) }),
  },
  parameters: { state: 'waiting-expiry', testID: 'charge-qr-expiry', ticket: 'M11' },
};

export const QrDePrueba: Story = {
  args: { sale: catalogSale({ latestAttempt: catalogAttempt({ simulated: true }) }) },
  parameters: { state: 'simulated', testID: 'charge-simulated' },
};

export const Preparando: Story = {
  render: () => <Preparing />,
  parameters: { state: 'loading', testID: 'charge-preparing' },
};

export const Comprobando: Story = {
  render: () => <Verifying expired={false} />,
  parameters: { state: 'uncertain', testID: 'charge-verifying', ticket: 'M10' },
};

export const ComprobandoVencido: Story = {
  render: () => <Verifying expired />,
  parameters: { state: 'uncertain-expired', testID: 'charge-verifying', ticket: 'M11' },
};

export const PagoRecibido: Story = {
  render: () => (
    <Received sale={catalogSale({ status: 'paid', covered: true, transfers: [paidTransfer] })} />
  ),
  parameters: {
    state: 'paid',
    testID: 'charge-received',
    design: 'Pen F6JGRG · 01·05 Pago recibido (N0Qhon)',
  },
};

export const PagoRecibidoSimulado: Story = {
  render: () => (
    <Received
      sale={catalogSale({
        status: 'paid',
        covered: true,
        latestAttempt: catalogAttempt({ status: 'paid', simulated: true }),
        transfers: [paidTransfer],
      })}
    />
  ),
  parameters: {
    state: 'paid-simulated',
    testID: 'charge-received-simulated',
    ticket: 'M26',
    design: 'Pen F6JGRG · 01·05 Pago recibido (N0Qhon)',
  },
};

export const EnRevision: Story = {
  render: () => (
    <UnderReview sale={catalogSale({ status: 'review', confirmedAmountCents: 60020 })} />
  ),
  parameters: { state: 'review', testID: 'charge-review', ticket: 'M12' },
};

export const NoVigente: Story = {
  render: () => (
    <View>
      <OutcomeHero tone="expired" onClose={stayHere} />
      <View style={styles.outcome}>
        <NotCurrent
          sale={catalogSale({
            status: 'open',
            latestAttempt: catalogAttempt({ status: 'expired', expiresAt: '2026-12-08T16:57:00Z' }),
          })}
        />
      </View>
    </View>
  ),
  parameters: {
    state: 'expired',
    testID: 'charge-not-current',
    ticket: 'M11',
    design: 'Pen F6JGRG · 01·06 Solicitud vencida (HCyuX)',
  },
};

export const SinConexion: Story = {
  render: () => (
    <View>
      <OutcomeHero tone="offline" onClose={stayHere} />
      <View style={styles.outcome}>
        <OfflineOutcome
          sale={catalogSale({ amountCents: 45000 })}
          checkedAt={new Date('2026-12-08T16:42:00Z')}
        />
      </View>
    </View>
  ),
  parameters: {
    state: 'offline',
    testID: 'charge-offline',
    ticket: 'M17c',
    design: 'Pen KdSOf · Sin conexión',
  },
};

export const Desconocido: Story = {
  render: () => <Unknown />,
  parameters: { state: 'error', testID: 'charge-unknown' },
};

export const Cuota: Story = {
  render: () => <QuotaNotice seconds={30} />,
  parameters: { state: 'quota', testID: 'charge-quota' },
};
