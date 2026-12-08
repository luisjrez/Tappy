import type { ApiFailure } from '@/api/http';
import type { OperatorAccess } from '@/domain/access';

export type LoginField = 'email' | 'password';

export type LoginFeedback = {
  general: string | null;
  fields: Partial<Record<LoginField, string>>;
};

type LoginProblem =
  ApiFailure | { ok: false; kind: 'malformed' } | Exclude<OperatorAccess, 'granted'>;

const fieldMessages: Record<LoginField, string> = {
  email: 'Escribe tu correo completo.',
  password: 'Escribe tu contraseña.',
};

const isLoginField = (field: string): field is LoginField =>
  field === 'email' || field === 'password';

const general = (message: string): LoginFeedback => ({ general: message, fields: {} });

const serverMessage = (reference: string | null): string =>
  reference === null
    ? 'Algo salió mal de nuestro lado. Intenta de nuevo en unos minutos.'
    : `Algo salió mal de nuestro lado. Si escribes a soporte, menciona la referencia ${reference}.`;

export const loginFeedback = (problem: LoginProblem): LoginFeedback => {
  if (problem === 'not_operator') {
    return general(
      'Esta cuenta no puede cobrar desde la app. Pide acceso de operador a tu administrador.',
    );
  }
  if (problem === 'inactive') {
    return general('Esta cuenta está desactivada. Pide ayuda a tu administrador.');
  }
  switch (problem.kind) {
    case 'unauthenticated':
      return general('Correo o contraseña incorrectos.');
    case 'invalid': {
      const fields = problem.fields.filter(isLoginField);
      return fields.length === 0
        ? general('Revisa tu correo y tu contraseña.')
        : {
            general: null,
            fields: Object.fromEntries(fields.map((field) => [field, fieldMessages[field]])),
          };
    }
    case 'network':
      return general('No pudimos conectar con Tappy. Revisa tu internet e intenta de nuevo.');
    case 'quota':
      return general(
        problem.retryAfterSeconds === null
          ? 'Demasiados intentos. Espera un momento y vuelve a intentar.'
          : `Demasiados intentos. Espera ${problem.retryAfterSeconds} segundos y vuelve a intentar.`,
      );
    case 'server':
      return general(serverMessage(problem.reference));
    default:
      return general(serverMessage(null));
  }
};
