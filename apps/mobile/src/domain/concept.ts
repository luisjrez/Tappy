export const CONCEPT_MAX_LENGTH = 40;

export type ConceptResult =
  { ok: true; concept: string | null } | { ok: false; reason: 'too_long' };

export const cleanConcept = (text: string): ConceptResult => {
  const cleaned = text.split(/\s+/).filter(Boolean).join(' ');
  if (cleaned.length > CONCEPT_MAX_LENGTH) {
    return { ok: false, reason: 'too_long' };
  }
  return { ok: true, concept: cleaned === '' ? null : cleaned };
};
