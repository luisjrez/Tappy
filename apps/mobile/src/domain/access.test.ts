import { operatorAccess } from './access';

const identity = { reference: 'r', email: 'a@b.mx' };

describe('operatorAccess', () => {
  it('grants the charge flow only to an active operator', () => {
    expect(operatorAccess({ ...identity, role: 'operator', status: 'active' })).toBe('granted');
  });

  it('never treats an admin as an operator', () => {
    expect(operatorAccess({ ...identity, role: 'admin', status: 'active' })).toBe('not_operator');
  });

  it('denies inactive or unknown identities', () => {
    expect(operatorAccess({ ...identity, role: 'operator', status: 'inactive' })).toBe('inactive');
    expect(operatorAccess({ ...identity, role: 'owner', status: 'active' })).toBe('not_operator');
    expect(operatorAccess({ ...identity, role: 'operator', status: 'suspended' })).toBe('inactive');
  });
});
