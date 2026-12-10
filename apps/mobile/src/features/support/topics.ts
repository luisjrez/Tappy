import type { IconName } from '@/components/app-icon';

export type HelpStep = { title: string; detail: string };

export type HelpTopic = {
  key: string;
  icon: IconName;
  question: string;
  lead?: string;
  steps?: HelpStep[];
  answer?: string;
  note?: string;
};

export const helpTopics: HelpTopic[] = [
  {
    key: 'codi',
    icon: 'circle-question-mark',
    question: '¿Qué es CoDi?',
    lead: 'Una forma de cobrar del Banco de México: tu cliente paga desde la app de su banco.',
    steps: [
      { title: 'Creas el cobro en Tappy', detail: 'Con el monto y, si quieres, un concepto.' },
      {
        title: 'Tu cliente lo autoriza en su banco',
        detail: 'Tu cliente escanea el QR desde la app de su banco.',
      },
      {
        title: 'Tappy te confirma el pago',
        detail: 'Solo cuando el banco lo confirma ves «Pago recibido».',
      },
    ],
    note: 'No todos los bancos tienen CoDi activo. Si tu cliente no lo encuentra, puede pagar de otra forma.',
  },
  {
    key: 'money',
    icon: 'landmark',
    question: '¿A dónde llega el dinero?',
    answer:
      'El pago va directo a la cuenta del comercio que preparó tu administrador. Tappy no guarda tu dinero ni puede moverlo.',
  },
  {
    key: 'received',
    icon: 'circle-check',
    question: '¿Cómo sé que un pago llegó?',
    answer:
      'Solo cuando ves «Pago recibido». Tappy lo muestra cuando lo confirma el banco; una captura de pantalla del cliente no basta.',
  },
  {
    key: 'pending',
    icon: 'clock-3',
    question: 'Un pago sigue pendiente',
    answer:
      '«Pendiente» significa que el banco aún no confirma el pago: no es dinero recibido. Espera en la pantalla del cobro o revísalo después en Historial. Si el QR vence, la app te dice si puedes generar otro.',
  },
  {
    key: 'rejected',
    icon: 'circle-x',
    question: 'El banco rechazó un pago',
    answer:
      'Si el banco rechazó o canceló el pago, no llegó dinero. Pide a tu cliente que lo intente de nuevo o crea un cobro nuevo.',
  },
  {
    key: 'offline',
    icon: 'wifi-off',
    question: 'Me quedé sin conexión',
    answer:
      'Tu cobro no se pierde si te quedas sin conexión o cierras la app. Al volver, Inicio muestra «Tienes un cobro en curso» para que revises su estado antes de cobrar de nuevo.',
  },
];

export const findHelpTopic = (key: string | undefined): HelpTopic | null =>
  helpTopics.find((topic) => topic.key === key) ?? null;
