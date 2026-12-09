import { useState } from 'react';
import { Share } from 'react-native';

import { readReceipt, type ReceiptResult } from '@/api/receipt';
import { AppButton } from '@/components/app-button';
import { receiptMessage } from '@/domain/receipt-message';
import { useSession } from '@/session/session-context';

import { OutcomeMessage } from './charge-form';

const DEFAULT_QUOTA_WAIT_SECONDS = 30;

type ReceiptProblem =
  | { kind: 'unavailable' }
  | { kind: 'unreachable' }
  | { kind: 'quota'; seconds: number }
  | { kind: 'failed'; reference: string | null };

type ShareState =
  { kind: 'idle' } | { kind: 'loading' } | ReceiptProblem | { kind: 'share_failed' };

type MessageResult = { kind: 'ready'; text: string } | ReceiptProblem;

const problemOf = (result: Exclude<ReceiptResult, { ok: true }>): ReceiptProblem => {
  switch (result.kind) {
    case 'not_found':
      return { kind: 'unavailable' };
    case 'network':
      return { kind: 'unreachable' };
    case 'quota':
      return { kind: 'quota', seconds: result.retryAfterSeconds ?? DEFAULT_QUOTA_WAIT_SECONDS };
    case 'server':
      return { kind: 'failed', reference: result.reference };
    default:
      return { kind: 'failed', reference: null };
  }
};

const useReceiptShare = (saleId: string) => {
  const { apiUrl, authorizedCall } = useSession();
  const [state, setState] = useState<ShareState>({ kind: 'idle' });

  const readMessage = async (baseUrl: string): Promise<MessageResult> => {
    try {
      const result = await authorizedCall((token) => readReceipt(baseUrl, token, saleId));
      if (result.ok) {
        return { kind: 'ready', text: receiptMessage(result.receipt) };
      }
      return problemOf(result);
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

  const shareReceipt = () => {
    void share();
  };

  return { state, shareReceipt };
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
    case 'quota':
      return (
        <OutcomeMessage
          testID="charge-receipt-quota"
          title="Espera un momento"
          message={`Se hicieron muchas consultas. Intenta de nuevo en ${state.seconds} segundos. El cobro no cambió.`}
          tone="warning"
        />
      );
    case 'failed':
      return (
        <OutcomeMessage
          testID="charge-receipt-failed"
          title="El servidor no pudo preparar el comprobante"
          message={
            state.reference === null
              ? 'Intenta de nuevo más tarde. El cobro no cambió.'
              : `Intenta de nuevo más tarde. Si escribes a soporte, menciona ${state.reference}. El cobro no cambió.`
          }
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
  const { state, shareReceipt } = useReceiptShare(saleId);
  return <ShareReceiptView state={state} onShare={shareReceipt} />;
};
