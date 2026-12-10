import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { amountFeedback } from '@/charge/amount-feedback';
import type { PendingSale, SaleRequestBody } from '@/charge/pending-sale';
import { confirmCharge } from '@/charge/confirm-charge';
import { AppButton } from '@/components/app-button';
import { FormBand } from '@/components/form-band';
import { ScreenScrollView } from '@/components/screen-scroll-view';
import { cleanConcept } from '@/domain/concept';
import { createIdempotencyKey } from '@/domain/idempotency';
import { parseAmountInput, SALE_MAX_AMOUNT_CENTS } from '@/domain/money';
import { receiverStatus } from '@/domain/receiver-status';
import { useReceiver } from '@/features/merchant/queries';
import { RestoringScreen } from '@/features/session/session-status-screen';
import { useSession } from '@/session/session-context';
import { space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { ChargeCapture } from './charge-capture';
import { OutcomeMessage, ReviewCard } from './charge-form';
import { usePendingSaleStore } from './pending';
import { pendingSaleKey } from './pending-sale-banner';

type Step =
  | { kind: 'capture'; amountError?: string; conceptError?: string; notice?: string }
  | { kind: 'review'; body: SaleRequestBody }
  | { kind: 'submitting'; pending: PendingSale }
  | { kind: 'uncertain'; pending: PendingSale; reference?: string }
  | { kind: 'conflict' }
  | { kind: 'forbidden' };

const paramOf = (value: string | string[] | undefined): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

const uncertainMessage = (reference?: string): string =>
  reference === undefined
    ? 'No sabemos si el cobro se creó. Reintenta: enviaremos la misma solicitud y no se duplicará.'
    : `No sabemos si el cobro se creó. Reintenta: enviaremos la misma solicitud y no se duplicará. Referencia de soporte: ${reference}.`;

export const NewChargeScreen = () => {
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { state, apiUrl, authorizedToken, expireSession } = useSession();
  const store = usePendingSaleStore();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [concept, setConcept] = useState('');
  const [step, setStep] = useState<Step>({ kind: 'capture' });
  const inFlight = useRef(false);
  const resume = paramOf(params.resume) !== null;
  const [merchantId, setMerchantId] = useState(paramOf(params.merchantId));
  const receiver = useReceiver(merchantId ?? '');

  useEffect(() => {
    if (!resume || store === null) {
      return;
    }
    let active = true;
    store
      .load()
      .then((pending) => {
        if (active && pending !== null) {
          setMerchantId(pending.body.merchant_id);
          setStep({ kind: 'uncertain', pending });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [resume, store]);

  if (state.status === 'restoring') {
    return <RestoringScreen />;
  }
  if (state.status !== 'signed_in') {
    return <Redirect href="/" />;
  }

  const review = () => {
    const parsedAmount = parseAmountInput(amount, SALE_MAX_AMOUNT_CENTS);
    const parsedConcept = cleanConcept(concept);
    if (!parsedAmount.ok || !parsedConcept.ok || merchantId === null) {
      setStep({
        kind: 'capture',
        amountError: parsedAmount.ok ? undefined : amountFeedback(parsedAmount.reason),
        conceptError: parsedConcept.ok ? undefined : 'El concepto puede tener hasta 40 caracteres.',
      });
      return;
    }
    setStep({
      kind: 'review',
      body: {
        merchant_id: merchantId,
        amount_cents: parsedAmount.cents,
        concept: parsedConcept.concept,
      },
    });
  };

  const submit = async (pending: PendingSale) => {
    if (inFlight.current || store === null || apiUrl === null) {
      return;
    }
    inFlight.current = true;
    setStep({ kind: 'submitting', pending });
    try {
      const result = await confirmCharge({ apiUrl, store, pending, getToken: authorizedToken });
      await queryClient.invalidateQueries({ queryKey: pendingSaleKey });
      switch (result.kind) {
        case 'created':
          router.replace({ pathname: '/charge/[saleId]', params: { saleId: result.saleId } });
          return;
        case 'uncertain':
          setStep({ kind: 'uncertain', pending, reference: result.reference });
          return;
        case 'rejected':
          setStep({
            kind: 'capture',
            notice: 'El servidor no aceptó el monto o el concepto. Revísalos e intenta de nuevo.',
          });
          return;
        case 'session_ended':
          await expireSession();
          return;
        case 'conflict':
        case 'forbidden':
          setStep({ kind: result.kind });
          return;
      }
    } catch {
      setStep({ kind: 'uncertain', pending });
    } finally {
      inFlight.current = false;
    }
  };

  const confirm = () => {
    if (step.kind === 'review') {
      void submit({ idempotencyKey: createIdempotencyKey(), body: step.body });
    }
  };
  const retry = () => {
    if (step.kind === 'uncertain') {
      void submit(step.pending);
    }
  };
  const edit = () => setStep({ kind: 'capture' });
  const goHome = () => router.replace('/home');
  const close = () => router.back();

  const canCharge = receiver.data !== undefined && receiverStatus(receiver.data).canCharge;
  const payee = receiver.data?.kind === 'configured' ? receiver.data.receiver : null;

  if (step.kind === 'capture') {
    return (
      <View testID="new-charge-screen" style={styles.capture}>
        <ChargeCapture
          amount={amount}
          concept={concept}
          amountError={step.amountError}
          conceptError={step.conceptError}
          notice={step.notice}
          onAmountChange={setAmount}
          onConceptChange={setConcept}
          onReview={review}
          onClose={close}
        />
      </View>
    );
  }

  const reviewing = step.kind === 'review' || step.kind === 'submitting';

  return (
    <ScreenScrollView
      testID="new-charge-screen"
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
      insetBehavior="never"
      bottomGap={0}
    >
      <FormBand
        testID="charge-step"
        title={reviewing ? 'Revisa el cobro' : 'Nuevo cobro'}
        onBack={reviewing ? edit : goHome}
      />
      <View style={styles.body}>
        {step.kind === 'review' || step.kind === 'submitting' ? (
          <>
            <ReviewCard
              amountCents={
                step.kind === 'review' ? step.body.amount_cents : step.pending.body.amount_cents
              }
              concept={step.kind === 'review' ? step.body.concept : step.pending.body.concept}
              payee={payee}
            />
            <AppButton
              testID="charge-confirm"
              label={step.kind === 'submitting' ? 'Creando cobro…' : 'Confirmar cobro'}
              onPress={confirm}
              disabled={step.kind === 'submitting' || !canCharge}
            />
            <AppButton
              testID="charge-edit"
              label="Editar"
              variant="secondary"
              onPress={edit}
              disabled={step.kind === 'submitting'}
            />
          </>
        ) : null}
        {step.kind === 'uncertain' ? (
          <>
            <ReviewCard
              amountCents={step.pending.body.amount_cents}
              concept={step.pending.body.concept}
              payee={payee}
            />
            <OutcomeMessage
              testID="charge-uncertain"
              title="Sin confirmar"
              message={uncertainMessage(step.reference)}
              tone="warning"
            />
            <AppButton testID="charge-retry" label="Reintentar" onPress={retry} />
          </>
        ) : null}
        {step.kind === 'conflict' ? (
          <>
            <OutcomeMessage
              testID="charge-conflict"
              title="No se creó el cobro"
              message="Puede que los cobros de tu comercio estén en pausa, o que esta solicitud ya se haya usado con otros datos. Revisa el estado de tu comercio y empieza un cobro nuevo."
              tone="error"
            />
            <AppButton testID="charge-home" label="Volver a Inicio" onPress={goHome} />
          </>
        ) : null}
        {step.kind === 'forbidden' ? (
          <>
            <OutcomeMessage
              testID="charge-forbidden"
              title="No se creó el cobro"
              message="Ya no tienes acceso para cobrar en este comercio."
              tone="error"
            />
            <AppButton testID="charge-home" label="Volver a Inicio" onPress={goHome} />
          </>
        ) : null}
      </View>
    </ScreenScrollView>
  );
};

const styles = StyleSheet.create({
  capture: { flex: 1 },
  content: { flexGrow: 1 },
  body: { flex: 1, gap: 18, paddingTop: space[24], paddingHorizontal: space[20] },
});
