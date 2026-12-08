import { cleanConcept } from './concept';

describe('cleanConcept', () => {
  it('collapses whitespace like the server and treats blank as no concept', () => {
    expect(cleanConcept('  Pedido   de   pan ')).toEqual({ ok: true, concept: 'Pedido de pan' });
    expect(cleanConcept('   ')).toEqual({ ok: true, concept: null });
  });

  it('rejects concepts longer than 40 characters after cleaning', () => {
    expect(cleanConcept('a'.repeat(40))).toEqual({ ok: true, concept: 'a'.repeat(40) });
    expect(cleanConcept('a'.repeat(41))).toEqual({ ok: false, reason: 'too_long' });
  });
});
