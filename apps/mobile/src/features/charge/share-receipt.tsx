import { useState } from 'react';
import { Share } from 'react-native';

import { readReceipt } from '@/api/receipt';
import { AppButton } from '@/components/app-button';
import { receiptMessage } from '@/domain/receipt-message';
import { useSession } from '@/session/session-context';

import { OutcomeMessage } from './charge-form';

export type ShareState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'unavailable' }
  | { kind: 'unreachable' }
  | { kind: 'share_failed' };

type MessageResult =
  { kind: 'ready'; text: string } | { kind: 'unavailable' } | { kind: 'unreachable' };

const useReceiptShare = (saleId: string) => {
  const { apiUrl, authorizedCall } = useSession();
  const [state, setState] = useState<ShareState>({ kind: 'idle' });

  const readMessage = async (apiUrl: string): Promise<MessageResult> => {
    try {
      const result = await authorizedCall((token) => readReceipt(apiUrl, token, saleId));
      if (result.ok) {
        return { kind: 'ready', text: receiptMessage(result.receipt) };
      }
      return { kind: result.kind === 'not_found' ? 'unavailable' : 'unreachable' };
    } catch {
      return { kind: 'unreachable' };
    }
  };

  const share = async () => {
    if (apiUrl === null) {
      return;
    }
    setState({ kind: 'loading' });
    const message = await readMessage(apiUrl);
    if (message.kind !== 'ready') {
      setState(message);
      return;
    }
    try {
      await Share.share({ message: message.text });
      setState({ kind: 'idle' });
    } catch {
      setState({ kind: 'share_failed' });
    }
  };

  const start = () => {
    void share();
  };

  return { state, start };
};

const ShareNotice = ({ state }: { state: ShareState }) => {
  switch (state.kind) {
    case 'unavailable':
      return (
        <OutcomeMessage
          testID="charge-receipt-unavailable"
          title="Sin comprobante"
          message="El servidor indica que este cobro no tiene una recepción confirmada. No compartas un comprobante hasta ver «Pago recibido»."
          tone="warning"
        />
      );
    case 'unreachable':
      return (
        <OutcomeMessage
          testID="charge-receipt-unreachable"
          title="No pudimos obtener el comprobante"
          message="Revisa tu internet e intenta de nuevo. El cobro no cambió."
          tone="error"
        />
      );
    case 'share_failed':
      return (
        <OutcomeMessage
          testID="charge-receipt-share-failed"
          title="No se pudo abrir la hoja de compartir"
          message="El cobro no cambió. Intenta de nuevo o comparte la referencia a mano."
          tone="error"
        />
      );
    case 'idle':
    case 'loading':
      return null;
  }
};

type ShareReceiptViewProps = { state: ShareState; onShare: () => void };

export const ShareReceiptView = ({ state, onShare }: ShareReceiptViewProps) => {
  const loading = state.kind === 'loading';
  return (
    <>
      <ShareNotice state={state} />
      <AppButton
        testID="charge-share-receipt"
        label={loading ? 'Preparando comprobante…' : 'Compartir comprobante'}
        variant="secondary"
        onPress={onShare}
        disabled={loading}
      />
    </>
  );
};

export const ShareReceipt = ({ saleId }: { saleId: string }) => {
  const { state, start } = useReceiptShare(saleId);
  return <ShareReceiptView state={state} onShare={start} />;
};
