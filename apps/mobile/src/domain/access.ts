export type Identity = {
  reference: string;
  email: string;
  role: string;
  status: string;
};

export type OperatorAccess = 'granted' | 'not_operator' | 'inactive';

export const operatorAccess = (identity: Identity): OperatorAccess => {
  if (identity.role !== 'operator') {
    return 'not_operator';
  }
  return identity.status === 'active' ? 'granted' : 'inactive';
};
